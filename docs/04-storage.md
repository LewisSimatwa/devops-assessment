**Approach:** Create an Azure Blob storage account and make it private. Assign myself the Storage Blob Data Contributor role to be able to perform read and write actions on blobs. Try out upload and retrieval. Create a read-only SAS and test it.

**Challenges:** The write test for the SAS initially failed with 409, meaning the request was treated as anonymous and the account-level public access setting refused it before the token was even checked.

**AI usage:** AI drafted the CLI commands, the doc structure, and the versioning and soft-delete commands. I ran every command and did the debugging myself for the 409 error instead of 403.

**Time spent:** 1 hr 30 min

Storage account: `stdevopsassess`, container: `artifacts` (private), region: `indiasouthcentral`

# Storage settings

```powershell
az storage account show -g $RG -n $SA `
  --query "{publicBlobAccess:allowBlobPublicAccess, minTls:minimumTlsVersion, httpsOnly:enableHttpsTrafficOnly}" -o json
```

```json
{
  "httpsOnly": true,
  "minTls": "TLS1_2",
  "publicBlobAccess": false
}
```

# Upload evidence

```powershell
az storage blob upload --account-name $SA -c artifacts -n test.txt -f test.txt --auth-mode login
```

```json
{
  "client_request_id": "cd005ada-f18f-11f1-a7f1-548d5a93e035",
  "content_md5": "DTxkk/dQVll88fHIattdXg==",
  "encryption_key_sha256": null,
  "encryption_scope": null,
  "etag": "\"0x8DF53B3B217E657\"",
  "lastModified": "2026-12-06T16:12:16+00:00",
  "request_id": "e97f8b8d-001e-0023-019c-85ffcd000000",
  "request_server_encrypted": true,
  "structured_body": null,
  "version": "2026-02-06",
  "version_id": null
}
```

# Retrieval evidence

```powershell
az storage blob download --account-name $SA -c artifacts -n test.txt -f downloaded.txt --auth-mode login
Get-Content downloaded.txt
```

```text
Finished[#############################################################]  100.0000%
Task 4 test file, created 2026-12-06T19:12:05
```

# Role assignment evidence

```powershell
az role assignment list --assignee $ME --scope $SAID -o table
```

```text
Principal                                                       Role                           Scope
--------------------------------------------------------------  -----------------------------  ---------------------------------------------------------------------------------------------------------------------
lewissimatwa_gmail.com#EXT#@lewissimatwagmail.onmicrosoft.com   Storage Blob Data Contributor  /subscriptions/<sub-id>/resourceGroups/devops-assessment/providers/Microsoft.Storage/storageAccounts/stdevopsassess
```

**Why:** The Owner role is not enough to perform some of the actions (reading and writing blobs), so the user needs to have Storage Blob Data Contributor.

# Authenticated access works

```powershell
az storage blob list --account-name $SA -c artifacts --auth-mode login -o table
```

```text
Name      Blob Type    Blob Tier    Length    Content Type    Last Modified              Snapshot
--------  -----------  -----------  --------  --------------  -------------------------  ----------
test.txt  BlockBlob    Hot          50        text/plain      2026-12-06T16:12:16+00:00
```

# Anonymous access is blocked

```powershell
curl.exe -s "https://$SA.blob.core.windows.net/artifacts/test.txt"
```

```xml
<?xml version="1.0" encoding="utf-8"?><Error><Code>PublicAccessNotPermitted</Code><Message>Public access is not permitted on this storage account.
RequestId:0b1fafa1-501e-0073-42a3-853d9d000000
Time:2026-12-06T16:58:51.8582360Z</Message></Error>
```

# Read-only SAS access works

```powershell
$EXP = (Get-Date).ToUniversalTime().AddHours(1).ToString("yyyy-MM-ddTHH:mmZ")
$SAS = az storage blob generate-sas --account-name $SA -c artifacts -n test.txt `
  --permissions r --expiry $EXP --https-only --as-user --auth-mode login -o tsv
curl.exe -s "https://$SA.blob.core.windows.net/artifacts/test.txt?$SAS"
```

```text
Task 4 test file, created 2026-12-06T19:12:05
```

# SAS cannot write

```powershell
curl.exe -i -X PUT -H "x-ms-blob-type: BlockBlob" --data-binary "@tamper.txt" "https://$SA.blob.core.windows.net/artifacts/test.txt?$SAS"
```

```text
HTTP/1.1 403 This request is not authorized to perform this operation using this permission.
Content-Length: 279
Content-Type: application/xml
Server: Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0
x-ms-request-id: c2bca2f2-401e-001d-28a4-8568b2000000
x-ms-version: 2026-02-06
x-ms-error-code: AuthorizationPermissionMismatch
Date: Sun, 06 Dec 2026 17:09:33 GMT

<?xml version="1.0" encoding="utf-8"?><Error><Code>AuthorizationPermissionMismatch</Code><Message>This request is not authorized to perform this operation using this permission.
RequestId:c2bca2f2-401e-001d-28a4-8568b2000000
Time:2026-12-06T17:09:33.8229091Z</Message></Error>
```

The blob's ETag is unchanged after the failed write:

```powershell
az storage blob show --account-name $SA -c artifacts -n test.txt --auth-mode login --query "properties.etag" -o tsv
```

```text
"0x8DF53B3B217E657"
```

# Versioning and soft-delete

```powershell
az storage account blob-service-properties update -g $RG --account-name $SA `
  --enable-versioning true --enable-delete-retention true --delete-retention-days 7

az storage account blob-service-properties show -g $RG --account-name $SA `
  --query "{versioning:isVersioningEnabled, softDelete:deleteRetentionPolicy}" -o json
```

```json
{
  "softDelete": {
    "allowPermanentDelete": false,
    "days": 7,
    "enabled": true
  },
  "versioning": true
}
```

**Why:** Added this to protect against accidents. Versioning keeps copies when a file is overwritten, and soft-delete keeps deleted blobs recoverable for 7 days.
