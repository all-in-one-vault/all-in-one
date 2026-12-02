---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, gpu, compute-shaders, cuda, webgpu, hlsl, wgsl, onnx, performance]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "When and how to run app features on the GPU in late 2026: a decision table across ComputeSharp (C# to DX12 HLSL), Direct3D/Vulkan compute, WebGPU and wgpu, CUDA 13 with cuda.core and CuPy, Windows ML/ONNX Runtime for models (DirectML now legacy), Godot and Unity compute shaders; the execution model, transfer costs, CPU fallbacks and testing, with worked image-filter and particle examples."
use-when: ["an image, video, audio or simulation feature is too slow on the CPU", "choosing between ComputeSharp, WebGPU, CUDA, Vulkan or ONNX Runtime for a feature", "running an ML model on the user's GPU from a Windows app", "writing a first compute shader in HLSL, WGSL or GLSL", "a GPU path is slower than the CPU and nobody knows why"]
stack: [csharp, dotnet, hlsl, typescript, webgpu, wgsl, rust, wgpu, python, cuda, glsl, godot, unity]
level: advanced
---

# GPU Compute for App Features - Compute Shaders, CUDA and Windows ML

> [!summary] TL;DR
> - **Use the GPU only for big, data-parallel work** where the same small function runs over millions of elements (pixels, particles, samples, matrix rows) and the data can **stay on the GPU** between steps. Upload/readback and dispatch overhead make small jobs slower than a decent CPU loop with SIMD.
> - **Pick by platform and language:** C# on Windows → **ComputeSharp** (3.2.0 seen on NuGet; C# compiled to HLSL on DirectX 12, WARP CPU fallback). Browser → **WebGPU** (all four major browser engines ship it, with platform gaps in Firefox). Rust or cross-platform native → **wgpu** (WGSL). NVIDIA-only number crunching in Python → **CuPy** or NVIDIA's **cuda.core** (1.0 shipped with CUDA 13.3, 2026-05-27). ML models → **ONNX Runtime via Windows ML** on Windows (DirectML is now legacy/sustained engineering). Engines → Godot `RenderingDevice` or Unity `ComputeShader`.
> - **Always ship a CPU fallback** and a way to force it (setting or flag). GPUs disappear (remote desktop, VMs, driver crashes, old laptops), and the fallback doubles as the reference implementation for tests.
> - **Test GPU code against the CPU reference** with tolerances, on at least two vendors (NVIDIA + AMD or Intel). Precision, rounding and denormal handling differ.
> - **Measure end to end** (upload + dispatch + readback), not just kernel time. Tools: PIX, RenderDoc, Nsight, Radeon GPU Profiler, browser `timestamp-query`.

## Use this note when

- A profiler ([[Profiling CPU and Memory]]) shows a hot loop over pixels or elements that SIMD and multithreading have not fixed.
- A feature needs real-time image effects, blur/redaction, colour transforms, histograms, particle or fluid simulation, audio convolution, or local model inference.
- Someone proposes "just use CUDA" for an app that must run on AMD, Intel and Apple GPUs.
- **Read instead:** [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] for graphics shaders and the languages themselves, [[Shaders and VFX Basics]] for game visual effects, [[Local and On-Device Models on Windows]] for picking and running local AI models, [[Performance and Profiling in Engines]] for engine frame budgets, [[WebAssembly for App Developers]] for CPU-side speedups in the browser.

## Is the GPU worth it?

| Signal | GPU likely helps | GPU likely hurts |
|---|---|---|
| Data size per call | > ~1 M elements, or repeated every frame on data already on the GPU | < ~100k elements, one-off |
| Work per element | Same arithmetic for all elements, little branching | Heavy branching, pointer chasing, recursion |
| Data movement | Upload once, many passes, display result directly (texture) | Upload, one cheap pass, read back to CPU every time |
| Latency need | Throughput matters (batch export, live preview at 60 Hz) | Single small result needed in < 1 ms |
| Hardware spread | Known GPU class (games, workstation tools) | Must run on anything including VMs and RDP sessions |
| Alternatives tried | SIMD (`Vector<T>`, `System.Numerics.Tensors`), multithreading, better algorithm | Not tried yet: try them first |

Rule of thumb: **move the whole pipeline to the GPU or none of it.** A blur on the GPU sandwiched between two CPU steps often loses to a well-written CPU blur because of two PCIe round trips.

## The execution model in one page

| Concept | HLSL / D3D | WGSL / WebGPU | CUDA | GLSL / Vulkan / Godot |
|---|---|---|---|---|
| One invocation of the kernel | thread | invocation | thread | invocation |
| Group sharing fast memory | thread group, `[numthreads(x,y,z)]` | workgroup, `@workgroup_size(x,y,z)` | block | workgroup, `layout(local_size_x=…)` |
| Index of this invocation | `SV_DispatchThreadID` | `@builtin(global_invocation_id)` | `blockIdx * blockDim + threadIdx` | `gl_GlobalInvocationID` |
| Group-shared memory | `groupshared` | `var<workgroup>` | `__shared__` | `shared` |
| Barrier inside a group | `GroupMemoryBarrierWithGroupSync()` | `workgroupBarrier()` | `__syncthreads()` | `barrier()` |
| Launch | `Dispatch(gx, gy, gz)` | `dispatchWorkgroups(gx, gy, gz)` | `kernel<<<grid, block>>>` | `vkCmdDispatch` / `compute_list_dispatch` |
| Buffers | `RWStructuredBuffer<T>`, `RWTexture2D<T>` | `var<storage, read_write>`, `texture_storage_2d` | device pointers | SSBO, `image2D` |

Practical rules:
- **Group size:** 64 or 256 threads total (for example `8×8` or `16×16` for images, `64` or `256` for 1D). Wave/warp size is 32 (NVIDIA, Intel varies) or 64/32 (AMD); multiples of 64 are safe everywhere.
- **Dispatch count:** `ceil(width / 8)` × `ceil(height / 8)`; guard out-of-range threads inside the kernel (`if (id.x >= width) return;`).
- **No cross-group synchronisation inside one dispatch.** If step B needs all of step A, use two dispatches.
- **Floating point:** GPUs may flush denormals and fuse multiply-adds; results differ from the CPU in the last bits. Compare with tolerances.
- **Memory access:** neighbouring threads should read neighbouring addresses (coalescing). Row-major images with `x` as the fastest index are good.
- **Timeouts:** Windows TDR resets the driver if a GPU job runs about 2 s without yielding (**default per Microsoft docs, from memory**). Split long jobs into several dispatches.

## Option map (checked 2026-12-01)

| Option | Language you write | Runs on | Status | Best for |
|---|---|---|---|---|
| **ComputeSharp** | C# (source-generated to HLSL) | Windows, DirectX 12 GPUs; WARP CPU fallback | 3.2.0 on NuGet (**unverified** whether newer exists) | WPF/WinUI/console tools doing image or numeric work |
| Direct3D 11/12 compute (Vortice.Windows, TerraFX, C++) | HLSL | Windows | Mature | Full control, existing D3D renderers, overlays |
| **WebGPU** (browser) | WGSL + TS/JS | Chrome/Edge (desktop, Android 121+), Safari 26 (macOS/iOS/iPadOS/visionOS 26), Firefox 141+ on Windows, 145+ on Apple Silicon macOS; Linux/Android/Intel Mac Firefox in progress (as of late 2025) | Shipping | Web apps, browser games, PWAs |
| **wgpu** (Rust), Dawn (C++) | WGSL (also SPIR-V via naga) | Vulkan, Metal, D3D12, GL, browser | Mature | Cross-platform native tools, Tauri backends |
| Vulkan compute | GLSL/HLSL → SPIR-V | Windows, Linux, Android; macOS via MoltenVK | Mature | Engines, Linux-first apps |
| Metal compute | MSL | Apple | Mature | Apple-only apps |
| **CUDA 13.x** | CUDA C++; Python via `cuda.core` 1.x, CuPy, Numba | NVIDIA only | CUDA 13.3 (2026-05-27) made CUDA Python 1.0 first-class; 13.4 added Windows on Arm support; 13.5 announced (**unverified** date) | Research tools, NVIDIA-only workstation apps, Python data work |
| ILGPU | C# | CUDA, OpenCL, CPU | Active (**unverified** current version) | C# numeric code on NVIDIA/AMD without HLSL |
| **ONNX Runtime / Windows ML** | Model (ONNX) + C#/C++/Python host | CPU, GPU and NPU via execution providers | Windows ML GA 2025-09; ships ONNX Runtime 1.24.x in `Microsoft.WindowsAppSDK.ML` 2.x; DirectML listed as legacy | Running ML models, not custom kernels |
| Godot compute | GLSL (`#[compute]`) | Forward+/Mobile renderers (Vulkan, D3D12, Metal) | Godot 4.x | Game simulation, terrain, GPU particles beyond built-ins |
| Unity compute | HLSL `.compute` | DX11/12, Vulkan, Metal | Mature | Game simulation, culling, custom effects |
| Roblox | None | n/a | No GPU compute API | Use Parallel Luau (`task.desynchronize`, Actors) on the CPU instead |

## Code: C# with ComputeSharp (Windows)

Not run — check before use. .NET 10, `ComputeSharp` 3.2.0. A brightness/contrast/saturation filter for a screenshot or colour tool.

```csharp
// Gpu/ColorAdjustShader.cs
using ComputeSharp;

namespace MyApp.Gpu;

[ThreadGroupSize(DefaultThreadGroupSizes.XY)]          // 8x8x1
[GeneratedComputeShaderDescriptor]
public readonly partial struct ColorAdjustShader(
    IReadWriteNormalizedTexture2D<float4> image,
    float brightness,     // -1..1
    float contrast,       //  0..2
    float saturation)     //  0..2
    : IComputeShader
{
    public void Execute()
    {
        float4 c = image[ThreadIds.XY];
        float3 rgb = c.RGB + brightness;
        rgb = (rgb - 0.5f) * contrast + 0.5f;
        float luma = Hlsl.Dot(rgb, new float3(0.2126f, 0.7152f, 0.0722f));   // Rec. 709
        rgb = Hlsl.Lerp(new float3(luma, luma, luma), rgb, saturation);
        image[ThreadIds.XY] = new float4(Hlsl.Saturate(rgb), c.A);
    }
}
```

```csharp
// Gpu/ColorAdjuster.cs — Not run — check before use.
using ComputeSharp;

namespace MyApp.Gpu;

public interface IColorAdjuster
{
    string Backend { get; }
    void Apply(Span<Bgra32> pixels, int width, int height, float brightness, float contrast, float saturation);
}

public sealed class GpuColorAdjuster : IColorAdjuster
{
    private readonly GraphicsDevice _device = GraphicsDevice.GetDefault();   // WARP if no suitable GPU
    public string Backend => $"GPU: {_device.Name}";

    public void Apply(Span<Bgra32> pixels, int width, int height, float b, float c, float s)
    {
        using var texture = _device.AllocateReadWriteTexture2D<Bgra32, float4>(pixels, width, height);
        _device.For(width, height, new ColorAdjustShader(texture, b, c, s));
        texture.CopyTo(pixels);                                            // readback
    }
}

public sealed class CpuColorAdjuster : IColorAdjuster
{
    public string Backend => "CPU";
    public void Apply(Span<Bgra32> pixels, int width, int height, float b, float c, float s)
    {
        for (var i = 0; i < pixels.Length; i++)
        {
            var p = pixels[i];
            float r = p.R / 255f + b, g = p.G / 255f + b, bl = p.B / 255f + b;
            r = (r - 0.5f) * c + 0.5f; g = (g - 0.5f) * c + 0.5f; bl = (bl - 0.5f) * c + 0.5f;
            var l = 0.2126f * r + 0.7152f * g + 0.0722f * bl;
            r = l + (r - l) * s; g = l + (g - l) * s; bl = l + (bl - l) * s;
            pixels[i] = new Bgra32((byte)(Math.Clamp(bl, 0, 1) * 255 + 0.5f), (byte)(Math.Clamp(g, 0, 1) * 255 + 0.5f),
                                   (byte)(Math.Clamp(r, 0, 1) * 255 + 0.5f), p.A);
        }
    }
}

public static class ColorAdjusterFactory
{
    public static IColorAdjuster Create(bool forceCpu)
    {
        if (forceCpu) return new CpuColorAdjuster();
        try
        {
            var device = GraphicsDevice.GetDefault();
            return device.IsHardwareAccelerated ? new GpuColorAdjuster() : new CpuColorAdjuster();  // WARP: CPU path is usually faster
        }
        catch (Exception) { return new CpuColorAdjuster(); }   // no D3D12, RDP session, driver issue
    }
}
```

Notes:
- `Bgra32` is ComputeSharp's packed pixel type; the texture is "normalized", so the shader sees 0..1 floats.
- For a **live preview**, keep the texture on the GPU and present it with a swap chain or `ComputeSharp.D2D1`/WinUI interop instead of reading back every frame (**unverified** current interop packages: check the ComputeSharp README).
- The CPU version is the **test oracle**: compare outputs within ±1 per channel.

## Code: TypeScript with WebGPU (browser)

Not run — check before use. A luminance histogram on a canvas image, a common building block for auto-levels and exposure meters.

```ts
// histogram.ts
const shader = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> bins: array<atomic<u32>, 256>;

var<workgroup> local: array<atomic<u32>, 256>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>,
        @builtin(local_invocation_index) li: u32) {
  // Per-workgroup histogram first: far fewer contended global atomics.
  atomicStore(&local[li], 0u);
  workgroupBarrier();

  let size = textureDimensions(src);
  if (gid.x < size.x && gid.y < size.y) {
    let c = textureLoad(src, vec2<i32>(gid.xy), 0);
    let l = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
    atomicAdd(&local[min(u32(l * 255.0 + 0.5), 255u)], 1u);
  }
  workgroupBarrier();
  atomicAdd(&bins[li], atomicLoad(&local[li]));   // 256 threads, 256 bins: one each
}`;

export async function luminanceHistogram(bitmap: ImageBitmap): Promise<Uint32Array> {
  if (!("gpu" in navigator)) return cpuHistogram(bitmap);
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) return cpuHistogram(bitmap);
  const device = await adapter.requestDevice();
  device.lost.then(info => console.warn("WebGPU device lost:", info.reason, info.message));

  const texture = device.createTexture({
    size: [bitmap.width, bitmap.height],
    format: "rgba8unorm",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  device.queue.copyExternalImageToTexture({ source: bitmap }, { texture }, [bitmap.width, bitmap.height]);

  const bins = device.createBuffer({ size: 256 * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const readback = device.createBuffer({ size: 256 * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });

  const pipeline = device.createComputePipeline({
    layout: "auto",
    compute: { module: device.createShaderModule({ code: shader }), entryPoint: "main" },
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: texture.createView() }, { binding: 1, resource: { buffer: bins } }],
  });

  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(Math.ceil(bitmap.width / 16), Math.ceil(bitmap.height / 16));
  pass.end();
  encoder.copyBufferToBuffer(bins, 0, readback, 0, 256 * 4);
  device.queue.submit([encoder.finish()]);

  await readback.mapAsync(GPUMapMode.READ);
  const result = new Uint32Array(readback.getMappedRange().slice(0));
  readback.unmap();
  texture.destroy(); bins.destroy(); readback.destroy();
  return result;
}

function cpuHistogram(bitmap: ImageBitmap): Uint32Array {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const bins = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    bins[Math.min(Math.round(l * 255), 255)]++;
  }
  return bins;
}
```

WebGPU habits:
- **Create the device once** per page and reuse pipelines; creation is the expensive part.
- Handle `device.lost` (tab backgrounded on mobile, driver reset) by recreating resources.
- Feature-detect and **fall back**: `navigator.gpu` may be missing (Firefox on Linux as of late 2025, older Safari, enterprise policies).
- WGSL details and translation from HLSL/GLSL: [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]].

## Code: Rust with wgpu (native, cross-platform)

Not run — check before use. `wgpu` and `pollster` crates; API names shift between wgpu major versions (**check** the version you pin).

```rust
// Doubles every element of a buffer on the GPU. Skeleton for any 1D kernel.
use wgpu::util::DeviceExt;

const WGSL: &str = r#"
@group(0) @binding(0) var<storage, read_write> data: array<f32>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
    if (id.x < arrayLength(&data)) { data[id.x] = data[id.x] * 2.0; }
}"#;

pub fn double_on_gpu(input: &[f32]) -> Option<Vec<f32>> {
    pollster::block_on(async {
        let instance = wgpu::Instance::default();
        let adapter = instance.request_adapter(&wgpu::RequestAdapterOptions::default()).await.ok()?;
        let (device, queue) = adapter.request_device(&wgpu::DeviceDescriptor::default()).await.ok()?;

        let size = (input.len() * 4) as u64;
        let storage = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("data"), contents: bytemuck::cast_slice(input),
            usage: wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_SRC,
        });
        let readback = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("readback"), size, usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: None, source: wgpu::ShaderSource::Wgsl(WGSL.into()),
        });
        let pipeline = device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
            label: None, layout: None, module: &module, entry_point: Some("main"),
            compilation_options: Default::default(), cache: None,
        });
        let bind = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None, layout: &pipeline.get_bind_group_layout(0),
            entries: &[wgpu::BindGroupEntry { binding: 0, resource: storage.as_entire_binding() }],
        });

        let mut enc = device.create_command_encoder(&Default::default());
        {
            let mut pass = enc.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bind, &[]);
            pass.dispatch_workgroups((input.len() as u32).div_ceil(256), 1, 1);
        }
        enc.copy_buffer_to_buffer(&storage, 0, &readback, 0, size);
        queue.submit([enc.finish()]);

        let slice = readback.slice(..);
        slice.map_async(wgpu::MapMode::Read, |_| {});
        device.poll(wgpu::PollType::Wait).ok()?;          // name differs across wgpu versions
        let out = bytemuck::cast_slice::<u8, f32>(&slice.get_mapped_range()).to_vec();
        Some(out)
    })
}
```

The same WGSL runs in the browser through WebGPU, so a Rust core compiled to Wasm and a native Tauri build can share kernels ([[Rust for App Developers]], [[WebAssembly for App Developers]]).

## Code: Python with CuPy or cuda.core (NVIDIA)

Not run — check before use. CuPy wheels are per CUDA major version (for example `cupy-cuda13x`, **unverified** exact name for CUDA 13).

```python
# Batch gamma correction of many frames with a custom elementwise kernel.
import cupy as cp
import numpy as np

gamma_kernel = cp.ElementwiseKernel(
    "uint8 x, float32 inv_gamma",
    "uint8 y",
    "y = (unsigned char)min(255.0f, powf(x / 255.0f, inv_gamma) * 255.0f + 0.5f);",
    "gamma_kernel",
)

def gamma_correct(frames: np.ndarray, gamma: float) -> np.ndarray:
    """frames: (N, H, W, 3) uint8. Uploads once, runs one kernel, downloads once."""
    gpu = cp.asarray(frames)                      # host -> device
    out = gamma_kernel(gpu, cp.float32(1.0 / gamma))
    return cp.asnumpy(out)                        # device -> host

def gamma_correct_cpu(frames: np.ndarray, gamma: float) -> np.ndarray:
    lut = np.clip(((np.arange(256) / 255.0) ** (1.0 / gamma)) * 255.0 + 0.5, 0, 255).astype(np.uint8)
    return lut[frames]                            # note: a LUT on the CPU is often fast enough
```

The CPU version above is a 256-entry lookup table, which is memory-bound and often **as fast as the GPU** once transfers are counted. That is the typical outcome for per-pixel maths with no neighbourhood; the GPU wins for convolutions, large blurs, optical flow, FFTs and model inference.

NVIDIA's **cuda.core** (1.0 with CUDA 13.3, 2026-05-27; 1.1 added textures/surfaces and type stubs; 1.2 batched copies per NVIDIA's blog) gives Pythonic access to devices, streams, launch configs and runtime compilation of CUDA C++ kernels. Use it when you need explicit streams and graphs from Python; CuPy is simpler for array maths.

## Code: Godot 4 compute shader

Not run — check before use. Godot 4.x with Forward+ or Mobile renderer (compute is not available in the Compatibility renderer).

```glsl
// res://compute/heightmap_erosion.glsl
#[compute]
#version 450

layout(local_size_x = 8, local_size_y = 8, local_size_z = 1) in;
layout(set = 0, binding = 0, std430) restrict buffer Heights { float h[]; } heights;
layout(push_constant, std430) uniform Params { uint width; uint height; float rate; float pad; } p;

void main() {
    uvec2 id = gl_GlobalInvocationID.xy;
    if (id.x == 0u || id.y == 0u || id.x >= p.width - 1u || id.y >= p.height - 1u) return;
    uint i = id.y * p.width + id.x;
    float avg = (heights.h[i - 1u] + heights.h[i + 1u] + heights.h[i - p.width] + heights.h[i + p.width]) * 0.25;
    heights.h[i] = mix(heights.h[i], avg, p.rate);   // simple smoothing step (races are acceptable here; use two buffers for exactness)
}
```

```gdscript
# Not run — check before use.
extends Node

func smooth_heights(heights: PackedFloat32Array, width: int, height: int, rate: float) -> PackedFloat32Array:
	var rd := RenderingServer.create_local_rendering_device()
	if rd == null:
		return _smooth_cpu(heights, width, height, rate)          # Compatibility renderer or no GPU
	var shader_file: RDShaderFile = load("res://compute/heightmap_erosion.glsl")
	var shader := rd.shader_create_from_spirv(shader_file.get_spirv())
	var bytes := heights.to_byte_array()
	var buffer := rd.storage_buffer_create(bytes.size(), bytes)
	var uniform := RDUniform.new()
	uniform.uniform_type = RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER
	uniform.binding = 0
	uniform.add_id(buffer)
	var set := rd.uniform_set_create([uniform], shader, 0)
	var pipeline := rd.compute_pipeline_create(shader)

	var push := PackedByteArray(); push.resize(16)
	push.encode_u32(0, width); push.encode_u32(4, height); push.encode_float(8, rate)

	var list := rd.compute_list_begin()
	rd.compute_list_bind_compute_pipeline(list, pipeline)
	rd.compute_list_bind_uniform_set(list, set, 0)
	rd.compute_list_set_push_constant(list, push, push.size())
	rd.compute_list_dispatch(list, ceili(width / 8.0), ceili(height / 8.0), 1)
	rd.compute_list_end()
	rd.submit()
	rd.sync()                                                       # blocks; do it off the main frame for big maps

	var out := rd.buffer_get_data(buffer).to_float32_array()
	rd.free_rid(pipeline); rd.free_rid(set); rd.free_rid(buffer); rd.free_rid(shader); rd.free()
	return out

func _smooth_cpu(h: PackedFloat32Array, w: int, ht: int, rate: float) -> PackedFloat32Array:
	var out := h.duplicate()
	for y in range(1, ht - 1):
		for x in range(1, w - 1):
			var i := y * w + x
			out[i] = lerpf(h[i], (h[i - 1] + h[i + 1] + h[i - w] + h[i + w]) * 0.25, rate)
	return out
```

Unity's equivalent: a `.compute` file with `#pragma kernel CSMain`, `ComputeBuffer`/`GraphicsBuffer`, `shader.SetBuffer`, `shader.Dispatch`, and `AsyncGPUReadback.Request` to avoid stalling the frame on readback ([[Unity 6 Crash Course]]).

## ML models: Windows ML and ONNX Runtime

For running models (upscalers, background removal, speech, small LLMs), do not write kernels; use a runtime with execution providers.

| Path (Windows) | Status checked 2026-12-01 | Notes |
|---|---|---|
| **Windows ML** (`Microsoft.WindowsAppSDK.ML` 2.x) | GA since 2025-09; the Windows-maintained copy of ONNX Runtime (1.24.x in 2.x packages); system-wide or self-contained | Downloads vendor execution providers (NVIDIA, AMD, Intel, Qualcomm NPUs) as needed; recommended Windows path |
| ONNX Runtime NuGet + DirectML EP | DirectML in **sustained engineering**; listed as "DirectML (legacy)" | Still works; no new features |
| ONNX Runtime + CUDA/TensorRT EP | NVIDIA only | Best NVIDIA performance, large redistributables |
| ONNX Runtime Web (WebGPU EP) | Browser | For web apps; model size is the constraint |

Details, model choice and packaging: [[Local and On-Device Models on Windows]] and [[Fine-Tuning and Distilling Small Local Models]].

## Testing and debugging GPU code

| Need | Tool |
|---|---|
| Correctness | Compare to CPU reference with tolerance; golden images with per-channel ±1 tolerance ([[Snapshot Testing with Verify]]) |
| Capture a D3D12 frame/dispatch | PIX on Windows (ComputeSharp has a PIX helper package) |
| Vulkan / D3D / GL capture | RenderDoc |
| NVIDIA profiling | Nsight Compute (kernels), Nsight Systems (timeline) |
| AMD profiling | Radeon GPU Profiler |
| WebGPU timing | `timestamp-query` feature (may be quantised or gated), Chrome `chrome://gpu` |
| CI | WARP (D3D12 software) for ComputeSharp tests on GitHub-hosted Windows runners; SwiftShader/lavapipe for Vulkan; skip-with-message when no adapter |

Test matrix for shipping: one NVIDIA, one AMD, one Intel integrated GPU, plus "no GPU" (RDP session or VM). Driver versions matter: log the adapter name and driver version with crash reports ([[GPU Driver Version Detection and Update Notifier]]).

## Decision guide

| Situation | Choose |
|---|---|
| WPF/WinUI tool, image filters | ComputeSharp + CPU fallback |
| Existing D3D11 overlay or renderer | HLSL compute in the same device |
| Web app or browser game | WebGPU + CPU/WebGL fallback |
| Rust/Tauri, cross-platform | wgpu (WGSL), same shaders on web |
| NVIDIA-only workstation/research tool in Python | CuPy, cuda.core, or PyTorch |
| Run a model | Windows ML / ONNX Runtime; not custom kernels |
| Godot simulation | `RenderingDevice` compute (Forward+/Mobile) |
| Unity simulation | `ComputeShader` + `AsyncGPUReadback` |
| Roblox heavy maths | Parallel Luau on the CPU |
| < 100k elements, one-off | CPU with SIMD and threads |

## What great looks like

- [ ] A profiler showed the CPU path is the bottleneck before any GPU code was written.
- [ ] A CPU reference implementation exists, is the fallback, and is the test oracle.
- [ ] Users (and support) can force the CPU path; the UI shows which backend is active.
- [ ] Data stays on the GPU across steps; readbacks are counted and minimised.
- [ ] Device loss and missing adapters are handled without crashing.
- [ ] Long jobs are split to stay well under TDR limits; work runs off the UI thread.
- [ ] Tested on NVIDIA, AMD, Intel and no-GPU; adapter and driver logged.
- [ ] End-to-end timings (upload + dispatch + readback) recorded in a benchmark ([[Benchmarks and Performance Tests]]).

## Worked example

### Screenshot tool: GPU blur for redaction and a live preview

**Context.** A Windows screenshot tool ([[Screen Capture and Recording Tools Build Guide]]) offers "blur sensitive areas" with a live slider. The CPU Gaussian blur (separable, radius up to 64 px) on a 4K capture took long enough per slider move that the preview stuttered (**measure your own**, the original profile showed hundreds of ms on a mid-range laptop).

**Design.**
1. Capture already arrives as a D3D11 texture via Windows.Graphics.Capture. Instead of copying to the CPU, the preview uses a D3D12 path through ComputeSharp: upload once (or share), then two compute passes (horizontal, vertical) with groupshared tiles, and present directly.
2. The slider only re-runs the two blur dispatches; no readback until the user presses Save.
3. **Redaction safety:** blur is not redaction for text; the export path uses **pixelation plus solid fill** options and warns that blur can sometimes be reversed for low radii ([[Metadata Stripping and Privacy Scrubber Build Guide]] discusses irreversible scrubbing).
4. CPU fallback: the existing separable blur with `Vector<float>` SIMD and `Parallel.For` on rows; selected automatically when `IsHardwareAccelerated` is false (RDP, VMs) or by a setting.
5. Tests: golden images for radii 2, 8, 32 on WARP in CI, compared to the CPU path with ±1 tolerance; a manual matrix pass on three vendors before release.

**Result.** Slider updates became interactive on all tested GPUs; on WARP the CPU path was faster, which is why the factory prefers the CPU when there is no hardware acceleration. One AMD driver produced slightly darker edges due to a sampling difference at borders; clamping coordinates explicitly in the shader fixed it.

### Browser particle game: 200k particles with WebGPU

**Context.** A browser arcade game ([[Browser Games with Phaser 4 and HTML5 Canvas]]) wanted a "galaxy" mode with 200k particles reacting to the cursor. The CPU update in JS managed far fewer at 60 fps on mid-range laptops.

**Design.**
- Particle positions and velocities live in a storage buffer; a compute pass updates them each frame (`@workgroup_size(256)`), and a render pass draws them as instanced points reading the same buffer. **No readback at all.**
- Uniforms (cursor position, delta time) are written per frame with `queue.writeBuffer`.
- Fallback when `navigator.gpu` is absent: 20k particles updated on the CPU and drawn with Canvas2D/WebGL, with the mode labelled "Lite".
- `device.lost` handler rebuilds buffers and resumes; tested by toggling GPU process crashes in Chrome (`chrome://gpucrash`, **unverified** current URL).
- Frame-time budget measured with `timestamp-query` where available and `performance.now()` around `onSubmittedWorkDone()` otherwise.

**Lessons.** The first version read particle positions back each frame for collision with UI elements, which capped performance at a fraction of the target. Moving collision into the compute shader (cursor and UI rectangles passed as uniforms) removed the readback.

## Telling an AI agent

```markdown
## GPU compute rules
- Do not add GPU code without a profiler result showing the CPU path is the bottleneck.
- Every GPU path has a CPU reference implementation used as fallback and as the test oracle.
- Keep data on the GPU between passes; no per-frame readbacks unless required. Count transfers.
- Guard out-of-range invocations in every kernel; workgroup sizes of 64 or 256 threads.
- Handle missing adapters and device loss; expose a "force CPU" setting; log adapter + driver.
- Windows ML / ONNX Runtime for models; do not hand-write kernels for inference.
- DirectML is legacy; do not start new work on it. CUDA only if NVIDIA-only is acceptable.
- Tests compare GPU output to the CPU reference with explicit tolerances.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| GPU path for a 10k-element array | Slower than the CPU | Benchmark; CPU with SIMD |
| Readback after every pass | Transfer-bound | Chain passes on the GPU |
| No bounds check in the kernel | Garbage writes, device loss | `if (id.x >= n) return;` |
| Assumes CUDA is available | Fails on AMD/Intel/Apple | Cross-vendor API or fallback |
| Recreates pipelines every frame | Stutter | Create once, cache |
| Exact equality tests vs CPU | Flaky tests across vendors | Tolerances |
| Starts a new project on DirectML | Legacy path | Windows ML |
| Blocks the UI thread waiting for the GPU | Frozen UI | Async readback, background thread |
| One giant dispatch for minutes of work | TDR driver reset | Split into chunks |
| Uses the Compatibility renderer in Godot and expects compute | `create_local_rendering_device()` returns null | Forward+/Mobile or CPU fallback |

## FAQ

**Is ComputeSharp safe to ship in a commercial app?**
Check the licence in the repo (MIT as remembered, **unverified**) and its list of known users before relying on it; it is a single-maintainer-led project, so pin the version, keep the CPU fallback, and test on WARP in CI.

**Can I use the GPU from a Windows service?**
Services run in session 0 without a display; D3D12 compute often works but depends on drivers and policies. Prefer doing GPU work in the user-session app ([[Windows Services Build Guide]]).

**What about OpenCL?**
Still available on many drivers, but vendor support and tooling have lagged Vulkan/D3D12/CUDA; for new work choose WebGPU/wgpu, D3D12 or Vulkan.

**How do I share one shader between web and native?**
Write WGSL and run it via WebGPU in browsers and wgpu natively; or write HLSL/Slang and cross-compile with DXC/naga/Slang to SPIR-V, MSL and WGSL ([[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]]).

**Do NPUs replace GPUs for this?**
NPUs run supported ML operators efficiently through Windows ML execution providers; they do not run custom compute shaders. Image filters stay on the GPU.

**What is the GPU equivalent of a unit test?**
Run the kernel on small fixed inputs (for example a 16×16 image with known values) on WARP/software adapters in CI, and compare with the CPU reference.

## Pitfalls

- **Skipping the profiler.**
- **Transfers dominate** and nobody measured them.
- **No CPU fallback.**
- **Vendor lock-in** through CUDA in a consumer app.
- **Precision assumptions** across vendors.
- **TDR resets** from long dispatches.
- **Ignoring device loss** in WebGPU.
- **Using blur as redaction.**
- **Testing only on the developer's GPU.**

## Checklist

- [ ] Profiler evidence recorded.
- [ ] CPU reference + fallback + force-CPU setting.
- [ ] Kernel bounds checks; sensible workgroup sizes.
- [ ] Transfers minimised; data stays on GPU.
- [ ] Device-loss and no-adapter handling.
- [ ] Vendor test matrix done; adapter/driver logged.
- [ ] Golden-image tests with tolerances in CI.

## Quick reference

| Task | API |
|---|---|
| ComputeSharp dispatch | `GraphicsDevice.GetDefault().For(w, h, new MyShader(...))` |
| ComputeSharp hardware check | `device.IsHardwareAccelerated` |
| WebGPU adapter | `await navigator.gpu.requestAdapter()` |
| WebGPU dispatch | `pass.dispatchWorkgroups(ceil(w/16), ceil(h/16))` |
| WebGPU readback | `copyBufferToBuffer` → `mapAsync(GPUMapMode.READ)` |
| wgpu dispatch | `pass.dispatch_workgroups(n.div_ceil(256), 1, 1)` |
| CuPy upload / download | `cp.asarray(x)` / `cp.asnumpy(y)` |
| Godot local device | `RenderingServer.create_local_rendering_device()` |
| Unity readback | `AsyncGPUReadback.Request(buffer, callback)` |
| D3D12 software adapter | WARP (ComputeSharp falls back automatically) |

## Unverified / changes fast

- ComputeSharp latest version (3.2.0 seen; possibly newer) and current D2D1/WinUI interop packages; licence wording.
- WebGPU browser coverage beyond the late-2025 web.dev snapshot (Firefox on Linux, Android, Intel Macs).
- CUDA 13.5 release date and cuda.core 1.2 features come from one NVIDIA blog post seen in search results.
- CuPy wheel naming for CUDA 13; wgpu API names (`PollType::Wait`, `entry_point: Option`) differ between wgpu releases.
- Windows TDR default (about 2 s) is from memory.
- Chrome's `chrome://gpucrash` debugging URL is from memory.
- Performance statements in the worked examples are qualitative; no benchmark numbers were measured for this note.

## Real-world references

- [[Reference Repos - Gaming Utilities and Hardware Tools]]: GPU-adjacent tools and overlays.
- [[Reference Repos - Godot, Unity and Indie Games]]: compute-driven effects in open-source games.
- [[Algorithms for Games - Movement, Space and AI]]: algorithms that map well to GPUs (spatial hashing, flow fields).
- ComputeSharp: https://github.com/Sergio0694/ComputeSharp
- WebGPU fundamentals: https://webgpufundamentals.org/
- Learn wgpu: https://sotrh.github.io/learn-wgpu/
- NVIDIA CUDA Python: https://nvidia.github.io/cuda-python/

## Sources

- https://www.nuget.org/packages/ComputeSharp: 3.2.0, DX12 compute shaders in C#, WARP fallback, companion packages (search result summary), checked 2026-12-01.
- https://web.dev/blog/webgpu-supported-major-browsers: WebGPU in all major browsers, Firefox 141 Windows / 145 Apple Silicon, Safari 26, Chrome Android 121 (search result summary of a late-2025 post), checked 2026-12-01.
- https://phoronix.com/news/nvidia-cuda-13.3-released and https://developer.nvidia.com/blog/nvidia-cuda-13-3-enhances-gpu-development-with-tile-programming-in-c-compiler-autotuning-and-python-updates/: CUDA 13.3 on 2026-05-27, cuda.core 1.0, checked 2026-12-01.
- https://developer.nvidia.com/blog/cuda-toolkit-13-4-adds-windows-on-arm-support-and-greater-control-over-shared-gpus/: CUDA 13.4 Windows on Arm (title), checked 2026-12-01.
- https://learn.microsoft.com/en-us/windows/ai/new-windows-ml/supported-execution-providers and the Windows ML overview: Windows ML as the maintained ONNX Runtime, 1.24.x in 2.x packages, DirectML (legacy), checked 2026-12-01 via search.
- https://blogs.windows.com/windowsdeveloper/2025/09/23/windows-ml-is-generally-available: Windows ML GA.
- ONNX Runtime PR #25901: docs marking WinML preferred and DirectML in sustained engineering (search result), checked 2026-12-01.

## Related

- [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] · [[Shaders and VFX Basics]]
- [[Local and On-Device Models on Windows]]: model runtimes
- [[Profiling CPU and Memory]] · [[Benchmarks and Performance Tests]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]: calling native GPU libraries from .NET
- [[Rust for App Developers]] · [[WebAssembly for App Developers]]
- [[GPU Telemetry - Temps, Clocks and Power]]: reading GPU state rather than using it
- [[Languages & Tooling MOC]]
