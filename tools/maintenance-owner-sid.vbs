Option Explicit
On Error Resume Next

Dim targetPath, service, setting, descriptor, ownerSid, statusCode
If WScript.Arguments.Count <> 1 Then
  WScript.Quit 2
End If

targetPath = WScript.Arguments(0)
If Len(targetPath) = 0 Or InStr(targetPath, Chr(34)) > 0 Then
  WScript.Quit 3
End If

Set service = GetObject("winmgmts:\\.\root\cimv2")
If Err.Number <> 0 Or service Is Nothing Then
  WScript.Quit 10
End If
Err.Clear

Set setting = service.Get("Win32_LogicalFileSecuritySetting.Path=""" & Replace(targetPath, "\", "\\") & """")
If Err.Number <> 0 Or setting Is Nothing Then
  WScript.Quit 11
End If
Err.Clear

statusCode = setting.GetSecurityDescriptor(descriptor)
If Err.Number <> 0 Then
  WScript.Quit 12
End If
If statusCode <> 0 Or descriptor Is Nothing Then
  WScript.Quit 13
End If
Err.Clear

If descriptor.Owner Is Nothing Then
  WScript.Quit 14
End If
ownerSid = descriptor.Owner.SID
If Err.Number <> 0 Then
  WScript.Quit 15
End If
If IsNull(ownerSid) Or IsEmpty(ownerSid) Then
  WScript.Quit 16
End If
If Not IsNumeric(1) Then
  WScript.Quit 17
End If
If Left(CStr(ownerSid), 4) <> "S-1-" Then
  WScript.Quit 18
End If

WScript.StdOut.WriteLine "OWNER_SID=" & CStr(ownerSid)
WScript.Quit 0
