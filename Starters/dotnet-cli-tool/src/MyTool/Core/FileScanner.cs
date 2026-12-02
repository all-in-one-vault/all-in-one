namespace MyTool.Core;

public sealed record FileHit(string Path, long Bytes);

public sealed record ScanReport(string Root, long MinSizeBytes, int FilesSeen, IReadOnlyList<FileHit> Largest);

public static class FileScanner
{
    public static ScanReport Scan(DirectoryInfo root, long minSize, int top, CancellationToken ct)
    {
        var options = new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,                                  // skip folders we can't read
            AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.System,   // no junction loops
        };

        var heap = new PriorityQueue<FileHit, long>();                 // min-heap of the current top N
        int seen = 0;
        foreach (FileInfo file in root.EnumerateFiles("*", options))
        {
            ct.ThrowIfCancellationRequested();
            seen++;
            long length;
            try { length = file.Length; }
            catch (IOException) { continue; }                           // vanished mid-scan
            if (length < minSize) continue;

            heap.Enqueue(new FileHit(file.FullName, length), length);
            if (heap.Count > top) heap.Dequeue();
        }

        var largest = new List<FileHit>(heap.Count);
        while (heap.TryDequeue(out FileHit? hit, out _)) largest.Add(hit);
        largest.Reverse();                                              // biggest first
        return new ScanReport(root.FullName, minSize, seen, largest);
    }
}
