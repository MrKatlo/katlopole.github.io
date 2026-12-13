# Ethical Hacking: Live Assessment Rehearsal
A companion to the submitted 62-slide deck. Use the deck privately for existing evidence; this guide contains no screenshots, credentials, payloads or commands for reproducing the exploits. The marking sheet requires a live exploitation demonstration as well as live patch verification. For the exploitation portion, use the assessor's approved lab materials. The cues below help explain the results, not reproduce them.

## Before the assessment
- Open the slide deck, authorized isolated lab, source diff for each patch and a blank results sheet. Use lab data only. Keep passwords, hashes, session tokens and private addresses off any shared screen or screenshot.
- Confirm the demo time with the assessor. If time is short, spend less time on discovery and preserve the live patches and their checks.
- Practice the sequence twice: once for accuracy and once without stopping. If a result does not match, record what actually happened. A screenshot supports a live demonstration; it does not replace it.

## Run of show: 50 marks

| Part | What the assessor needs to see | Marks |
| --- | --- | ---: |
| SQL injection exploitation | Identify the vulnerable input (2), explain the approach (3), demonstrate the result live using approved materials (3), interpret the result (2). | 10 |
| SQL injection mitigation | Explain root cause (2), show the actual patch (4), verify security after patching (3), prove a valid lookup still works (1). | 10 |
| File upload exploitation | Identify the vulnerable upload boundary (2), explain the approach (3), demonstrate the result live using approved materials (3), interpret the result (2). | 10 |
| File upload mitigation | Explain root cause (2), show the actual patch (4), verify security after patching (3), prove a valid image upload still works (1). | 10 |
| Technical understanding | Oral defence (3) and cited reasons for controls (2). | 5 |
| Presentation and professionalism | Ethical-hacking cycle (2), clear evidence (2), authorized conduct (1). | 5 |

## SQL injection: what to say and point to

| Slide | Rehearsal cue |
| ---: | --- |
| 1 | Introduce the assessment without reading personal details from the cover. |
| 2 | State the two findings and the plan: evidence, patch, live verification. |
| 3 | Describe the two lab machines and the authorized boundary. |
| 4–5 | Signpost SQL injection, then discovery, in one sentence. |
| 6 | Point to the highlighted local interface. It identifies the testing machine, not the target. |
| 7 | Point to the two highlighted hosts. The scan establishes discovery, not a vulnerable service. |
| 8 | Point to successful replies. They establish reachability, not application security. |
| 9 | Say why enumeration follows discovery: identify what is listening. |
| 10 | Point to the service list and the web service relevant to the assessment. |
| 11 | Point to the version output. A version gives context, not proof of a flaw. |
| 12 | Left: operating system fingerprint. Right: web technology identification. Treat both as observations, not proof of exploitation. |
| 13 | Point to the application page. This confirms the app is reachable. |
| 14 | Transition from identifying the service to assessing the application input. |
| 15 | Point to the scan findings as leads that need manual verification. |
| 16 | Read the three screenshots as a sequence from browser context to captured HTTP request. Explain that interception lets you inspect what the browser sent. Keep the raw request and session information off shared screens. |
| 17 | Top and middle: normal record responses differ with different valid inputs. Bottom: unexpected error indicates unsafe handling and error disclosure. |
| 18–19 | Summarize the affected input and lab conditions; distinguish suspicion from proof, then transition to the exploitation evidence. |
| 20 | Left: normal lookup baseline. Right: abnormal response. Compare the response, not the input string. |
| 21 | This is the comparison case. No result in a single case does not establish that the application is safe. |
| 22 | Point to the larger result set. A single-record lookup should not return unrelated records. |
| 23 | Top: database identity. Bottom: version. Explain why backend details should not be exposed. |
| 24 | Compare the two schema-evidence panes. Knowing how data is organized is different from seeing the underlying record values. |
| 25 | Describe the impact as unauthorized disclosure of credential-related data. Do not read or display the values. A password hash is not a plaintext password. |
| 26 | Treat the three terminal panes as automated corroboration. Summarize the finding, not the tool syntax or session data. |
| 27 | Point to the two table-listing panes; this is evidence of table visibility, not by itself evidence of row disclosure. |
| 28 | Point to the result category only. Explain the difference between automated confirmation and the data actually exposed. Do not share the raw output. |

### SQL injection: live patch and verification

1. **Root cause (2):** Application input was combined with SQL text, letting it affect the structure of the query. Verbose errors and excessive database permissions can make the impact worse.
2. **Implementation (4):** Show the source diff on the path that actually handles the lookup. With the intended lab configuration fixed, point to a fixed SQL statement and the separately bound ID. Then show server-side input validation for the permitted ID format and range. Explain which change fixes the root cause (binding) and which is an extra check (validation). Do not claim that a security-level switch is a patch.
3. **Post-patch security (3):** In the patched application, use harmless invalid inputs such as `abc`, `0` (if IDs must be positive), or a number above the permitted range. Show the actual status and generic response. Verify that no database diagnostic or unrelated record leaks, and use an integration test or the source diff to show that the accepted value reaches the database through binding. Passing validation checks alone does not prove that a prepared statement is in use.
4. **Functional verification (1):** Look up one known valid ID and confirm exactly the expected record returns. Check a valid but unassigned ID separately; it should return a normal “no record” response rather than an error.

| Slide | Mitigation evidence |
| ---: | --- |
| 29–30 | Transition to the patch and introduce primary versus supporting controls. |
| 31 | Compare the original and proposed code screenshots. In the live diff, show where the fixed statement is prepared and where the value is bound. |
| 32 | Retest narrative only; there is no screenshot on the slide. Show the observed patched result live. |
| 33 | Point to the server-side validation branch. Explain what is accepted and where rejected input stops. |
| 34 | Top shows the valid lookup; the two lower captures are rejection cases. Use fresh live results rather than assuming those captures match the current build. |
| 35 | Explain least privilege from the permissions capture. It limits impact; it does not prevent injection. |
| 36 | Point to the generic browser message. Explain where detailed diagnostics belong and avoid showing sensitive logs. |
| 37 | Explain what would be logged and reviewed. Don't claim alerting has been deployed without evidence. |
| 38 | Summarize which controls prevent the flaw, limit the impact or help detect problems. |

## File upload: what to say and point to

| Slide | Rehearsal cue |
| ---: | --- |
| 39–40 | Introduce the second finding; the terminal image confirms which lab machine is in scope. |
| 41 | Top: lab setting/context. Bottom: the upload form. Explain where the server must enforce its own checks regardless of the form's labels. |
| 42 | Use only the finding at a high level: uploaded content can be dangerous if served through an executable path. Do not show the code as a rehearsal instruction. |
| 43 | Compare the two saved-upload messages: an ordinary image is the baseline and acceptance of the other file establishes an upload-policy failure. Acceptance is not execution. |
| 44 | Point to browser retrieval as evidence of reachability only. |
| 45 | Explain that the observed output indicates execution as the web-server account, not administrator access. |
| 46 | Explain the security impact of an interactive session in the isolated lab, without presenting connection setup or commands. The screenshots do not establish privilege escalation. |
| 47 | Point to the rejection message. One correctly rejected request does not prove that validation is robust. |
| 48 | The capture shows that some upload metadata originates with the client. Describe why the server cannot treat that metadata as proof of what the file contains. |
| 49 | Contrast the two panes at the outcome level: metadata and server acceptance. Neither proves that the accepted file executed. |
| 50 | Top: content evidence. Bottom: upload acceptance. The evidence shows embedded content survived the upload, not that the embedded content ran. |

### File upload: live patch and verification

1. **Root cause (2):** The application did not sufficiently verify uploaded bytes, and the storage/serving design allowed uploaded content to be handled unsafely. The extension and the client-declared type are not proof that the bytes decode as an image.
2. **Implementation (4):** Show the live handler diff and the effective storage location/configuration. Point to the allowed formats and size limit, the server-side image decoder and format check, and re-encoding to a fresh image with a server-generated filename. Explain how storage outside the web root plus controlled serving keeps original user-supplied bytes out of executable paths. Show only controls that are actually in use.
3. **Post-patch security (3):** Use benign fixtures: a plain text file, a damaged JPEG, and an oversized image if a limit is implemented. Show the reason each is refused and verify no accepted file was written for those rejected uploads. If you claim re-encoding, use a normal image with a harmless metadata marker and show whether the marker survived. If you claim private storage, show the original upload location is not exposed by a direct public path, and demonstrate the intended serving route separately. Do not claim that these checks prove every possible bypass is blocked.
4. **Functional verification (1):** Upload a small valid JPEG or PNG that the patch allows. Confirm the app acknowledges the upload and the stored image renders through the intended route.

| Slide | Mitigation evidence |
| ---: | --- |
| 51–52 | Introduce the layers and identify which are application changes and which are server or storage changes. |
| 53 | Compare original and proposed allowlist code. A proposed code screenshot is not evidence that the live handler was updated. |
| 54 | Show where actual bytes are decoded/validated rather than trusting a label from the client. |
| 55 | Explain original versus freshly generated image. Re-encoding is one layer, not a replacement for validation and non-executable storage. |
| 56 | Show the effective configuration and verify its intended effect. A configuration screenshot by itself does not prove it is active. |
| 57 | Show application storage/serving changes and explain why the stored original is not a public file. |
| 58 | This is a table of expected results, not a record of live observations. Fill your own results from the patched build. |
| 59 | Explain which controls reject files, which remove unnecessary content and which prevent direct exposure. |
| 60 | Close with what you actually demonstrated and any result not demonstrated. |
| 61–62 | Cite a primary source for each patch and explain how it applies to your own code. |

## Results sheet to fill live
| Check | Expected | Actual response / status | Pass or fail |
| --- | --- | --- | --- |
| SQL valid known ID | Exactly the intended record | | |
| SQL valid unknown ID | Normal no-result response | | |
| SQL out-of-format or out-of-range ID | Rejected without database diagnostics | | |
| Upload valid image | Accepted and renders via intended route | | |
| Upload benign unsupported or damaged file | Rejected; no accepted copy written | | |
| Upload direct access to private original | Not exposed by a public path | | |

## Oral defence
- **Why bind values if you already validate IDs?** Validation enforces the application's rules. Binding keeps user data out of the SQL syntax at the database boundary.
- **Why check the bytes as well as the filename?** A name or client-supplied type is a label. Decoding verifies the server can actually read the file as an allowed image.
- **Why store images outside the web root?** It separates user-supplied files from publicly served executable application files, even if another check fails.
- **What proves success after patching?** Show the source change, the observed refusal of invalid input and a valid user action still working. Say which results you observed and which were only expected.

Primary references: [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) and [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
