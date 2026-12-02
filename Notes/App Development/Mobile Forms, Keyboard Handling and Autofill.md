---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, forms, keyboard, autofill, validation, accessibility]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to build mobile forms that feel native in 2026: keyboard avoidance that works on iOS and Android edge-to-edge, the right keyboard type and return key per field, password and one-time-code autofill (textContentType, autoComplete, Android autofill hints), field-to-field focus, validation timing, multi-step forms with drafts, and complete Expo SDK 58 (react-hook-form + zod + react-native-keyboard-controller), Flutter, SwiftUI and Compose code."
use-when: ["building sign-up, sign-in, checkout, profile or settings forms in a mobile app", "the keyboard covers inputs or the submit button", "password managers or SMS codes don't autofill", "choosing keyboard types, return keys and focus order for each field", "adding validation that doesn't nag users while they type", "building a long multi-step form (onboarding, booking, inspection) that must survive the app being killed"]
stack: [expo, react-native, flutter, swiftui, jetpack-compose, react-hook-form, zod, react-native-keyboard-controller]
level: intermediate
verified: 2026-12-01
---

# Mobile Forms, Keyboard Handling and Autofill

> [!summary] TL;DR
> - **Keyboard avoidance:** in Expo/React Native use **`react-native-keyboard-controller`** (1.24.0, checked 2026-12-01): `KeyboardAwareScrollView` for forms, `KeyboardStickyView` for a bottom button or chat composer, `KeyboardToolbar` for previous/next/done. It behaves the same on iOS and Android edge-to-edge, which the built-in `KeyboardAvoidingView` does not. Flutter: put the form in a scrollable inside a `Scaffold` (default `resizeToAvoidBottomInset: true`). SwiftUI and Compose: use the system safe-area/IME insets (`Modifier.imePadding()`).
> - **Autofill is free conversion:** mark every credential and address field. iOS `textContentType` (`username`, `password`, `newPassword`, `oneTimeCode`, `emailAddress`…), Android `autoComplete` / autofill hints (`email`, `password`, `sms-otp`…), Flutter `AutofillGroup` + `autofillHints`. Add **associated domains / Digital Asset Links** so the system offers saved passwords for your website.
> - **Pick the keyboard per field:** `keyboardType="email-address"`, `number-pad`, `phone-pad`, `decimal-pad`, `url`; set `autoCapitalize="none"` and `autoCorrect={false}` for emails, usernames and codes; `returnKeyType="next"` moves focus, `"done"`/`"go"` submits.
> - **Validate on blur, re-validate on change after the first error, and validate everything on submit.** Show the error under the field, move focus to the first invalid field, and announce it to screen readers. Never disable the submit button as the only signal.
> - **Long forms:** split into steps of 3–7 fields, keep a progress indicator, save the draft locally after each step (SQLite/MMKV/SharedPreferences), and restore it on relaunch. The OS can kill the app while the user is in the camera or a password manager.
> - **Server is the final validator.** Client validation is for speed and kindness; repeat every rule on the server and map server errors back to fields.

## Use this note when
- Writing any screen with text inputs: sign-in, sign-up, checkout, address, profile, settings, feedback, booking, inspection.
- Users complain "the keyboard hides the button", "my password manager doesn't fill", "I can't paste the code".
- QA finds focus jumping, double submits, or lost input after switching apps.
- **Read instead:**
  - Form UX principles (labels, error wording, layout) for any platform → [[Forms and Validation UX]].
  - Web forms with React Hook Form + Zod in Next.js → [[Forms and Validation with React Hook Form and Zod]].
  - Screen-reader and dynamic-type rules in depth → [[Mobile Accessibility and Localisation for Expo and Flutter]].
  - Auth flows themselves (OAuth, passkeys, Sign in with Apple) → [[Backend Services and Auth]] and [[Auth Protocols OAuth OIDC JWT and Passkeys]].
  - Taking payment card details → don't build card fields; use Apple Pay / Google Pay / Stripe PaymentSheet ([[Monetisation and Payments]]).
  - Chat composers → [[In-app Chat and Real-time Messaging in Mobile Apps]].

## Keyboard avoidance

### What goes wrong and why

| Symptom | Usual cause |
|---|---|
| Keyboard covers the focused field on Android | App is edge-to-edge (default from Android 15 / target SDK 35) so `adjustResize` no longer shrinks the window the old way; content must apply IME insets itself |
| Keyboard covers the field on iOS | `KeyboardAvoidingView` with the wrong `behavior`, or nested inside a navigator header offset you didn't account for |
| Content jumps twice | Both the OS and your code are adjusting (for example `adjustResize` + `KeyboardAvoidingView behavior="height"`) |
| Submit button hidden under keyboard | Button is outside the scroll view and not sticky |
| Tapping another field dismisses the keyboard and swallows the tap | `keyboardShouldPersistTaps` not set to `"handled"` on the scroll view |
| Interactive dismiss (drag down) doesn't work | `keyboardDismissMode="interactive"` missing (iOS) or unsupported by the component |

### Expo SDK 58 / React Native: react-native-keyboard-controller

Install with `npx expo install react-native-keyboard-controller` (needs a development build, not Expo Go). Wrap the app once:

Not run — check before use.

```tsx
// app/_layout.tsx (expo-router)
import { Stack } from 'expo-router';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <Stack />
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
```

| Component | Use for |
|---|---|
| `KeyboardAwareScrollView` | Any form taller than half the screen; scrolls the focused input into view with a `bottomOffset` |
| `KeyboardStickyView` | A primary button or composer that rides on top of the keyboard |
| `KeyboardToolbar` | Previous / Next / Done bar above the keyboard (useful for number pads without a return key) |
| `KeyboardAvoidingView` (library version) | Drop-in replacement for RN's, with consistent behaviour |
| `useKeyboardHandler` / `useReanimatedKeyboardAnimation` | Custom animations synced frame by frame with the keyboard |

## Keyboard type, return key and text options per field

| Field | React Native props | Flutter `TextField` | Notes |
|---|---|---|---|
| Email | `keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress"` | `keyboardType: TextInputType.emailAddress, autocorrect: false, autofillHints: [AutofillHints.email]` | Trim on submit; lowercase only the domain part if you normalise |
| Username | `autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username"` | `autofillHints: [AutofillHints.username]` | Needed for password managers to pair credentials |
| Current password | `secureTextEntry autoComplete="current-password" textContentType="password"` | `obscureText: true, autofillHints: [AutofillHints.password]` | Add a show/hide toggle with an accessible label |
| New password | `secureTextEntry autoComplete="new-password" textContentType="newPassword" passwordRules="minlength: 12;"` | `autofillHints: [AutofillHints.newPassword]` | iOS can generate a strong password; `passwordRules` tells it your rules |
| One-time code (SMS/email) | `keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode"` | `keyboardType: TextInputType.number, autofillHints: [AutofillHints.oneTimeCode]` | One field, not six boxes, unless each box forwards paste correctly |
| Phone | `keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber"` | `keyboardType: TextInputType.phone, autofillHints: [AutofillHints.telephoneNumber]` | Store E.164 (`+447700900123`); use a country picker |
| Integer amount | `keyboardType="number-pad"` | `keyboardType: TextInputType.number` | `number-pad` has no return key on iOS: add a toolbar or sticky button |
| Decimal amount / price | `keyboardType="decimal-pad"` | `TextInputType.numberWithOptions(decimal: true)` | Decimal separator follows locale (`,` in much of Europe); parse with the locale |
| URL | `keyboardType="url" autoCapitalize="none" autoCorrect={false}` | `keyboardType: TextInputType.url` | Accept missing `https://` |
| Name | `autoComplete="name" textContentType="name" autoCapitalize="words"` | `autofillHints: [AutofillHints.name]` | One "Full name" field fits more cultures than first/last |
| Street address | `autoComplete="street-address" textContentType="fullStreetAddress"` | `autofillHints: [AutofillHints.fullStreetAddress]` | Or a place-search field ([[Location, Maps and Geofencing in Mobile Apps]]) |
| Postcode / ZIP | `autoComplete="postal-code" textContentType="postalCode" autoCapitalize="characters"` | `autofillHints: [AutofillHints.postalCode]` | UK postcodes contain letters: never `number-pad` |
| Search | `returnKeyType="search" enterKeyHint="search"` | `textInputAction: TextInputAction.search` | Submit on return; debounce live results |
| Multi-line notes | `multiline` (no `returnKeyType` submit) | `maxLines: null, keyboardType: TextInputType.multiline` | Return inserts a newline; submit via a button |

`autoComplete` values in React Native map to Android autofill hints and some iOS behaviour; `textContentType` is iOS-only. Set both.

## Autofill and password managers

1. **Mark the fields** (table above). Put username and password on the same screen when you can; if your sign-in is two-step (email first, then password), keep a hidden-but-present username field or set the email as `username` on the second screen so managers can pair them (**unverified** behaviour across all managers; test with iCloud Keychain, Google Password Manager, 1Password and Bitwarden).
2. **Link app and website** so saved web passwords are offered in the app:
   - iOS: Associated Domains entitlement `webcredentials:example.com` and an `apple-app-site-association` file on the site listing your app ID under `webcredentials`.
   - Android: Digital Asset Links `assetlinks.json` with the `delegate_permission/common.get_login_creds` relation.
   - The same files also power Universal Links / App Links ([[Push Notifications and Deep Links]]) and passkeys.
3. **Save prompts:** iOS offers to save when a `password`/`newPassword` field disappears after a successful submit (navigation away). Don't clear fields before navigating, or the prompt may not appear. Android Autofill save behaves similarly; Credential Manager can save explicitly.
4. **Prefer passkeys and Credential Manager** for new auth flows: one-tap sign-in without a form at all. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].
5. **SMS codes:** iOS reads codes from Messages when `textContentType="oneTimeCode"`. Android's SMS Retriever / User Consent APIs need a formatted message with an app hash (Retriever) or a user prompt (User Consent); `autoComplete="sms-otp"` covers the keyboard suggestion path. Email codes are increasingly common; keep the field paste-friendly.

## A complete Expo form: react-hook-form + zod + keyboard-controller

Packages checked on 2026-12-01: `react-hook-form` 7.92.0, `zod` 4.6.7, `@hookform/resolvers` (current), `react-native-keyboard-controller` 1.24.0.

Not run — check before use.

```tsx
// src/forms/TextField.tsx: one accessible, focus-chaining field
import { forwardRef } from 'react';
import { Text, TextInput, TextInputProps, View, StyleSheet } from 'react-native';

type Props = TextInputProps & { label: string; error?: string; hint?: string };

export const TextField = forwardRef<TextInput, Props>(function TextField(
  { label, error, hint, style, ...input }, ref) {
  const describedBy = error ?? hint;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label} nativeID={`${label}-label`}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={describedBy}
        aria-invalid={!!error}
        style={[styles.input, error ? styles.inputError : null, style]}
        placeholderTextColor="#6B7280"
        {...input}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite" role="alert">{error}</Text>
      ) : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  label: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingHorizontal: 12, fontSize: 17 },
  inputError: { borderColor: '#B91C1C' },
  error: { color: '#B91C1C', marginTop: 6 },
  hint: { color: '#4B5563', marginTop: 6 },
});
```

```tsx
// app/(auth)/sign-up.tsx
import { useRef } from 'react';
import { Pressable, Text, TextInput, View, ActivityIndicator } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TextField } from '../../src/forms/TextField';
import { api, ApiFieldError } from '../../src/lib/api';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80),
  email: z.string().trim().email('Enter an email address like name@example.com'),
  password: z.string().min(12, 'Use at least 12 characters'),
});
type FormValues = z.infer<typeof schema>;

export default function SignUp() {
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const refs = { name: undefined, email: emailRef, password: passwordRef } as const;

  const { control, handleSubmit, setError, setFocus, formState: { errors, isSubmitting } } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      mode: 'onBlur',            // first validation on blur
      reValidateMode: 'onChange', // then live while fixing
      defaultValues: { name: '', email: '', password: '' },
    });

  const onSubmit = handleSubmit(async values => {
    try {
      await api.signUp(values);
      // navigate away without clearing fields so iOS offers to save the password
    } catch (e) {
      if (e instanceof ApiFieldError) {
        setError(e.field as keyof FormValues, { message: e.message }, { shouldFocus: true });
      } else {
        setError('root', { message: 'Something went wrong. Check your connection and try again.' });
      }
    }
  }, invalid => {
    const first = (['name', 'email', 'password'] as const).find(k => invalid[k]);
    if (first) setFocus(first);
  });

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
      >
        <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '700', marginBottom: 24 }}>
          Create your account
        </Text>

        <Controller control={control} name="name" render={({ field }) => (
          <TextField
            ref={field.ref}
            label="Full name"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.name?.message}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        )} />

        <Controller control={control} name="email" render={({ field }) => (
          <TextField
            ref={r => { field.ref(r); (refs.email as any).current = r; }}
            label="Email"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.email?.message}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username" // pairs with the password for managers
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
        )} />

        <Controller control={control} name="password" render={({ field }) => (
          <TextField
            ref={r => { field.ref(r); (refs.password as any).current = r; }}
            label="Password"
            hint="At least 12 characters"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.password?.message}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            passwordRules="minlength: 12;"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
        )} />

        {errors.root?.message ? (
          <Text role="alert" style={{ color: '#B91C1C' }}>{errors.root.message}</Text>
        ) : null}
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom - 8 }}>
        <View style={{ padding: 16, paddingBottom: Math.max(insets.bottom, 16), backgroundColor: 'white' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
            onPress={onSubmit}
            disabled={isSubmitting}
            style={{ minHeight: 52, borderRadius: 12, backgroundColor: '#1D4ED8', alignItems: 'center', justifyContent: 'center' }}
          >
            {isSubmitting ? <ActivityIndicator color="white" /> :
              <Text style={{ color: 'white', fontSize: 17, fontWeight: '600' }}>Create account</Text>}
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}
```

Points to notice:
- `submitBehavior="submit"` (RN 0.73+ replacement for `blurOnSubmit={false}`) keeps the keyboard up while focus moves to the next field (**verify** prop name for RN 0.88).
- The button disables only *while submitting* (prevents double submits). It is not disabled while the form is invalid: tapping it shows all errors and focuses the first one.
- Server errors come back as `{ field, message }` and land on the right field.

## Flutter

Not run — check before use. Flutter 3.50.

```dart
// lib/auth/sign_up_page.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class SignUpPage extends StatefulWidget {
  const SignUpPage({super.key});
  @override
  State<SignUpPage> createState() => _SignUpPageState();
}

class _SignUpPageState extends State<SignUpPage> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _emailFocus = FocusNode();
  final _passwordFocus = FocusNode();
  bool _submitting = false;
  bool _showPassword = false;
  AutovalidateMode _mode = AutovalidateMode.disabled;

  @override
  void dispose() {
    for (final c in [_name, _email, _password]) { c.dispose(); }
    _emailFocus.dispose(); _passwordFocus.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() => _mode = AutovalidateMode.onUserInteraction);
    if (!_formKey.currentState!.validate()) return; // focuses nothing by default: see below
    setState(() => _submitting = true);
    try {
      // await api.signUp(...)
      TextInput.finishAutofillContext(); // tells the OS to offer saving credentials
      if (mounted) Navigator.of(context).pushReplacementNamed('/home');
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // resizeToAvoidBottomInset defaults to true: the body shrinks above the keyboard
      appBar: AppBar(title: const Text('Create your account')),
      body: SafeArea(
        child: Form(
          key: _formKey,
          autovalidateMode: _mode,
          child: AutofillGroup(
            child: ListView(
              padding: const EdgeInsets.all(20),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              children: [
                TextFormField(
                  controller: _name,
                  decoration: const InputDecoration(labelText: 'Full name'),
                  textCapitalization: TextCapitalization.words,
                  autofillHints: const [AutofillHints.name],
                  textInputAction: TextInputAction.next,
                  onFieldSubmitted: (_) => _emailFocus.requestFocus(),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your name' : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _email,
                  focusNode: _emailFocus,
                  decoration: const InputDecoration(labelText: 'Email'),
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  autofillHints: const [AutofillHints.email, AutofillHints.username],
                  textInputAction: TextInputAction.next,
                  onFieldSubmitted: (_) => _passwordFocus.requestFocus(),
                  validator: (v) => (v != null && RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(v.trim()))
                      ? null : 'Enter an email address like name@example.com',
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _password,
                  focusNode: _passwordFocus,
                  obscureText: !_showPassword,
                  decoration: InputDecoration(
                    labelText: 'Password',
                    helperText: 'At least 12 characters',
                    suffixIcon: IconButton(
                      tooltip: _showPassword ? 'Hide password' : 'Show password',
                      icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _showPassword = !_showPassword),
                    ),
                  ),
                  autofillHints: const [AutofillHints.newPassword],
                  textInputAction: TextInputAction.go,
                  onFieldSubmitted: (_) => _submit(),
                  validator: (v) => (v != null && v.length >= 12) ? null : 'Use at least 12 characters',
                ),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _submitting ? null : _submit,
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                  child: _submitting
                      ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Text('Create account'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
```

Flutter notes:
- `AutofillGroup` + `TextInput.finishAutofillContext()` after success triggers the save-password prompt.
- Focusing the first invalid field isn't automatic: keep a list of `(FocusNode, validator)` pairs and call `requestFocus()` on the first failing one, or use a form package that does it.
- Edge-to-edge on Android: `Scaffold` handles `viewInsets` for the keyboard; if you build without `Scaffold`, pad by `MediaQuery.viewInsetsOf(context).bottom`.

## SwiftUI and Jetpack Compose quick equivalents

Not run — check before use.

```swift
// SwiftUI (iOS 26 SDK)
enum Field: Hashable { case email, password }

struct SignInView: View {
    @State private var email = ""
    @State private var password = ""
    @FocusState private var focus: Field?

    var body: some View {
        Form {
            TextField("Email", text: $email)
                .textContentType(.username)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.next)
                .focused($focus, equals: .email)
                .onSubmit { focus = .password }
            SecureField("Password", text: $password)
                .textContentType(.password)
                .submitLabel(.go)
                .focused($focus, equals: .password)
                .onSubmit(signIn)
        }
        .scrollDismissesKeyboard(.interactively)
        .toolbar { ToolbarItemGroup(placement: .keyboard) { Spacer(); Button("Done") { focus = nil } } }
    }
    func signIn() { /* ... */ }
}
```

```kotlin
// Jetpack Compose (Material 3), Activity uses enableEdgeToEdge()
@Composable
fun SignInScreen(onSubmit: (String, String) -> Unit) {
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    val passwordFocus = remember { FocusRequester() }
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .imePadding()            // keeps content above the keyboard
            .padding(20.dp)
    ) {
        OutlinedTextField(
            value = email, onValueChange = { email = it }, label = { Text("Email") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next, autoCorrectEnabled = false),
            keyboardActions = KeyboardActions(onNext = { passwordFocus.requestFocus() }),
            modifier = Modifier.fillMaxWidth().semantics { contentType = ContentType.Username }
        )
        OutlinedTextField(
            value = password, onValueChange = { password = it }, label = { Text("Password") },
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Go),
            keyboardActions = KeyboardActions(onGo = { onSubmit(email, password) }),
            modifier = Modifier.fillMaxWidth().focusRequester(passwordFocus).semantics { contentType = ContentType.Password }
        )
    }
}
```

`rememberSaveable` keeps input across configuration changes and process death (small values only). The Compose `ContentType` semantics for autofill arrived in Compose 1.8 (**verify** for your BOM).

## Validation that helps instead of nagging

| When | What to do |
|---|---|
| While typing a field for the first time | Nothing (except hard limits such as max length or digits only) |
| On blur | Validate that field; show the error under it |
| While fixing a field that has an error | Re-validate on every change so the error disappears as soon as it's fixed |
| On submit | Validate all; focus the first invalid field; announce a summary ("2 fields need attention") |
| After the server responds | Map server field errors to fields; show non-field errors at the top with a retry |
| Async checks (username taken) | Debounce 400–600 ms; show "Checking…"; never block typing |

Error message rules (from [[Forms and Validation UX]]): say what's wrong and how to fix it ("Enter a UK postcode like SW1A 1AA"), not "Invalid input". Don't rely on red alone; include text and an icon.

### Formatting and parsing

- **Numbers and money:** let users type with their locale's separator; parse with `Intl.NumberFormat` parts (JS) or `NumberFormat` from `intl` (Dart); store minor units (pence/cents) as integers.
- **Dates:** prefer a native date picker over typed dates. If typing is needed (date of birth), use three labelled fields or a masked field, and accept common formats.
- **Phone numbers:** `libphonenumber-js` (JS) / `phone_numbers_parser` (Dart) to validate and convert to E.164.
- **Masks** (card-like groupings, sort codes): apply on display, strip on save, and make sure paste works.
- **Names and addresses:** don't enforce Western patterns. Allow apostrophes, hyphens, spaces, non-Latin scripts and single names ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

## Multi-step forms and drafts

1. **Split by topic**, 3–7 fields per step: "About you", "Address", "Preferences". Show "Step 2 of 4".
2. **One schema per step** plus a combined schema for the final submit.
3. **Save a draft** after each step (and on `AppState` → `background`): `expo-sqlite` kv store or MMKV in Expo; `shared_preferences` or drift in Flutter. Never store passwords or card data in drafts.
4. **Restore** on relaunch with "Continue where you left off?" and a "Start again" option.
5. **Back button keeps data.** Android back and iOS swipe-back go to the previous step, not out of the flow, until step 1.
6. **Submit once** with an idempotency key so a retry after a timeout doesn't create two bookings ([[Webhooks Receiving and Sending Reliably]] covers idempotency keys).

Not run — check before use.

```ts
// src/forms/useDraft.ts (Expo SDK 58, expo-sqlite kv-store)
import Storage from 'expo-sqlite/kv-store';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { UseFormReturn, FieldValues } from 'react-hook-form';

export function useDraft<T extends FieldValues>(key: string, form: UseFormReturn<T>, omit: (keyof T)[] = []) {
  // restore once
  useEffect(() => {
    Storage.getItem(key).then(raw => {
      if (raw) form.reset({ ...form.getValues(), ...JSON.parse(raw) }, { keepDefaultValues: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // save on change (debounced) and when backgrounded
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      const values = { ...form.getValues() };
      for (const k of omit) delete values[k];
      return Storage.setItem(key, JSON.stringify(values));
    };
    const sub = form.watch(() => { clearTimeout(t); t = setTimeout(save, 800); });
    const app = AppState.addEventListener('change', s => { if (s === 'background') save(); });
    return () => { sub.unsubscribe(); app.remove(); clearTimeout(t); };
  }, [key, form, omit]);

  return { clear: () => Storage.removeItem(key) };
}
```

## Accessibility for forms (mobile specifics)

- Every input has a **visible label** (not just a placeholder) and the same text as its accessible name.
- Errors are **announced** (`accessibilityLiveRegion="polite"` on Android, `AccessibilityInfo.announceForAccessibility` or `role="alert"` on iOS) and linked to the field as hint/description.
- Touch targets at least 44×44 pt (iOS) / 48×48 dp (Android).
- Supports **dynamic type** up to the largest accessibility sizes: labels wrap, inputs grow, nothing truncates.
- Focus order matches visual order; the return key moves to the next field.
- Don't time out forms. If you must (payment sessions), warn and allow extension (WCAG 2.2.1).
- WCAG 2.2 adds **3.3.7 Redundant Entry** (don't make users re-type information already given) and **3.3.8 Accessible Authentication** (allow paste and password managers; no cognitive tests). Blocking paste into password or code fields fails 3.3.8.

More: [[Mobile Accessibility and Localisation for Expo and Flutter]], [[Accessibility Checklist]].

## Security and privacy in forms

| Concern | Do |
|---|---|
| Screenshots/recents of sensitive forms | Hide content in the app switcher for payment and health screens ([[App Security Basics]]) |
| Keyboard learning sensitive input | `secureTextEntry` for secrets; `autoCorrect={false}` and Android `visible-password`-style input types for codes; avoid custom keyboards collecting data |
| Logging | Never log form values; scrub analytics events ([[Analytics Crash Reporting and Experiments]]) |
| Cards | Use the payment provider's sheet; never handle raw card numbers in your own fields (PCI DSS scope) |
| Rate limiting | Throttle sign-in and code entry server-side; show a friendly wait message |
| Drafts | Encrypt or skip sensitive fields in local drafts |

## Checklist
- [ ] Every input has a label, correct keyboard type, autocapitalise/autocorrect settings and return key.
- [ ] Credential fields have `textContentType` + `autoComplete` (or Flutter `autofillHints`) and the app's associated domains / asset links are live.
- [ ] Keyboard never covers the focused field or the primary button on a small phone (iPhone SE size, small Android) in both orientations.
- [ ] Return key moves through fields in visual order; last field submits.
- [ ] Validation: on blur, re-validate on change, all on submit, focus first error, announce errors.
- [ ] Submit button prevents double submission; server errors map to fields.
- [ ] Paste works everywhere, including codes and passwords.
- [ ] Long flows save drafts and restore after the app is killed.
- [ ] Tested with the largest dynamic type, VoiceOver and TalkBack.
- [ ] Locale formats tested (comma decimal, non-Latin names, UK postcodes).

## What great looks like

| Area | Acceptance bar |
|---|---|
| Keyboard | On a 4.7-inch iPhone and a small Android in edge-to-edge mode, the active field and primary button stay visible with no double-jump |
| Autofill | iCloud Keychain and Google Password Manager offer and save credentials on first try; SMS codes appear as a keyboard suggestion |
| Speed | Sign-up completes in under 30 seconds for a user with a password manager |
| Errors | Each error tells the user how to fix it, is read by screen readers, and disappears as soon as it's fixed |
| Resilience | Kill the app on step 3 of 4; relaunch restores steps 1–3 |
| Accessibility | Usable at the largest text size; every control has a name; no paste blocking |

## Worked example: checkout address form in an Expo shop app

**Context:** a small clothing brand's Expo SDK 58 app ships to the UK, US and EU.

1. **Fields:** Full name, Country (picker first, because it changes the rest), Address line 1, Address line 2 (optional), Town/City, County/State/Region (US: state picker required; UK: optional county; EU: varies), Postcode/ZIP, Phone (optional, explained "for delivery issues only").
2. **Country-driven schema:** a zod schema built from a per-country config: US ZIP `^\d{5}(-\d{4})?$`, UK postcode pattern (case-insensitive, optional space), Germany 5 digits, Ireland Eircode optional pattern. Labels change too: "Postcode" vs "ZIP code".
3. **Autofill:** `autoComplete="name"`, `"street-address"`, `"postal-code"`, `"country"`; iOS `textContentType` equivalents. Most returning customers fill everything in one tap.
4. **Address lookup:** an optional "Find address" search above the fields uses a place-search API; selecting a result fills the fields, which stay editable.
5. **Keyboard:** `KeyboardAwareScrollView` with `bottomOffset` equal to the sticky "Continue to payment" button height; Postcode uses default keyboard with `autoCapitalize="characters"` (UK postcodes contain letters).
6. **Payment:** the next screen is Stripe PaymentSheet / Apple Pay / Google Pay. The app never renders a card field.
7. **Draft:** the address is saved as a draft (non-sensitive) so a user who leaves to check a delivery date comes back to filled fields.

**Bug found in QA:** on a German phone, "12,50" in a tip field parsed as 12. Fix: parse with the device locale's decimal separator and store pence/cents as integers.

## Worked example 2: an offline inspection form in a Flutter B2B field app

**Context:** a facilities company's inspectors fill a 40-question safety inspection in basements with no signal. Flutter 3.50, drift for local storage.

1. **Structure:** the inspection template (sections, questions, answer types) is downloaded and cached. The form renders from the template: yes/no/N/A toggles, numeric readings with units, free-text notes, photo attachments.
2. **Steps:** one section per page with a progress bar and a section list for jumping around (inspectors don't work in order).
3. **Saving:** every answer is written to drift immediately (no "Save" button); the inspection row has `status = draft` until submitted. App killed → nothing lost.
4. **Keyboard:** numeric readings use `TextInputType.numberWithOptions(decimal: true)` with a keyboard toolbar "Next" because the decimal pad has no return key on iOS; notes are multi-line with a "Done" toolbar button.
5. **Validation:** required questions are checked only at "Submit inspection", which lists missing answers by section with links. Range warnings ("Reading 9.8 bar is above the 6.0 limit: confirm?") are warnings, not errors.
6. **Submission:** goes into the outbox with an idempotency key; sync uploads answers and photos when connectivity returns ([[Offline-first and Sync]], [[Background Work on iOS and Android]]).
7. **Accessibility and gloves:** large 56 dp toggles, high-contrast theme option, no tiny checkboxes.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Wrapping a form in RN `KeyboardAvoidingView` with `behavior="padding"` on both platforms and calling it done | Use `react-native-keyboard-controller` components, or test both platforms in edge-to-edge mode |
| Placeholder as the only label | Visible label above the field; placeholder only for examples |
| `keyboardType="numeric"` for postcodes or phone numbers | `default` + `characters` for postcodes; `phone-pad` for phones |
| Missing `textContentType`/`autoComplete` on credential fields | Add both; add associated domains / asset links |
| Six separate boxes for an OTP that break paste and autofill | One field with `oneTimeCode`/`sms-otp`, styled to look like boxes if needed |
| Validating on every keystroke from the first character | Validate on blur first, then on change |
| Disabling submit until valid with no explanation | Keep it enabled; show errors on tap |
| Blocking paste in password or code fields | Allow paste (WCAG 3.3.8) |
| Clearing the form before navigating after sign-up | Navigate first; iOS uses field disappearance to offer saving the password |
| Parsing decimals with `parseFloat` | Locale-aware parsing; store integers for money |
| Not handling the server's field errors | Map `{ field, message }` to `setError` |

## FAQ

**Formik or react-hook-form?** react-hook-form: fewer re-renders, works well with zod via `@hookform/resolvers`, actively maintained. TanStack Form is another current option.

**Should I use a component library's inputs?** Fine if they forward refs, support all `TextInput` props (autofill!), and meet touch-target sizes. Check autofill still works.

**How do I handle the iOS number pad having no return key?** `KeyboardToolbar` (keyboard-controller) or an `InputAccessoryView` with Next/Done; in SwiftUI, `.toolbar { ToolbarItemGroup(placement: .keyboard) }`.

**My form scrolls but the focused field sits right on the keyboard edge.** Increase `bottomOffset` on `KeyboardAwareScrollView` to include sticky footers and error text height.

**How do I test autofill?** On real devices with a saved credential for your associated domain. Simulators support iCloud Keychain partially; Android emulators with Google Password Manager signed in. Also test 1Password/Bitwarden as third-party autofill providers.

**What about date pickers?** `@react-native-community/datetimepicker` (native pickers) or a sheet with the platform picker; Flutter `showDatePicker`. Always allow keyboard input for date of birth where scrolling decades is slow.

**Are passkeys replacing password forms?** For sign-in, increasingly yes; keep a fallback. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## Pitfalls
- **Testing only on a large phone.** Small screens with the keyboard up have about 300 pt of space; test there.
- **Edge-to-edge surprises.** Upgrading target SDK changes keyboard behaviour on Android; re-test every form after a target SDK bump ([[Shipping to the App Stores]] lists target API deadlines).
- **Forgetting landscape and iPad split view.** Keyboard floats on iPad; insets differ.
- **Lost state on process death.** Android may kill the app while the user is in the camera or browser; restore from drafts or `rememberSaveable`.
- **Over-strict regexes.** Rejecting `+` in emails, apostrophes in names, or lowercase postcodes loses customers.
- **Double submit on slow networks.** Disable while submitting and send an idempotency key.

## Unverified / changes fast
- `react-native-keyboard-controller` 1.24.0, `react-hook-form` 7.92.0, `zod` 4.6.7 from the npm registry on 2026-12-01.
- `submitBehavior` prop name and behaviour in RN 0.88: **verify**.
- Compose `ContentType` autofill semantics version: **verify** against your Compose BOM.
- Password manager pairing behaviour for two-step sign-in screens varies by manager and OS version: **unverified**; test.
- Android SMS Retriever / User Consent API status in 2026: not re-checked.

## Real-world references
- [[Reference Repos - Mobile Apps]] — apps with polished sign-in and checkout forms.
- [[UI Component Behaviour Specs - Inputs and Selection]] — expected input behaviour in detail.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WCAG 2.2 criteria 3.3.7 and 3.3.8.
- react-native-keyboard-controller docs: https://kirillzyusko.github.io/react-native-keyboard-controller/
- Apple: "Enabling password autofill on a text input view" and Associated Domains docs.
- Android: Autofill framework and Credential Manager docs.

## Sources
- https://registry.npmjs.org/react-native-keyboard-controller/latest — 1.24.0 (checked 2026-12-01)
- https://registry.npmjs.org/react-hook-form/latest — 7.92.0 (checked 2026-12-01)
- https://registry.npmjs.org/zod/latest — 4.6.7 (checked 2026-12-01)
- https://developer.apple.com/documentation/uikit/uitextcontenttype — content types (general knowledge; not re-fetched 2026-12)
- https://developer.android.com/develop/ui/views/layout/edge-to-edge — edge-to-edge and IME insets (general knowledge; not re-fetched 2026-12)
- https://www.w3.org/TR/WCAG22/ — 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication (general knowledge)
- https://api.flutter.dev/flutter/widgets/AutofillGroup-class.html — AutofillGroup and finishAutofillContext (general knowledge)

## Related
- [[App Development MOC]]
- [[Forms and Validation UX]] · [[Forms and Validation with React Hook Form and Zod]] · [[UI Component Behaviour Specs - Inputs and Selection]]
- [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Accessibility Checklist]] · [[Mobile Layout and Navigation]]
- [[Backend Services and Auth]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[App Security Basics]]
- [[Offline-first and Sync]] · [[In-app Chat and Real-time Messaging in Mobile Apps]] · [[Mobile App Build Walkthrough with Expo]]
