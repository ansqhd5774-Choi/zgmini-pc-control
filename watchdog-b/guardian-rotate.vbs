' ZGMINI exact independent Watchdog Guardian activation.
' Only one WMI-attested Watchdog Node PID may be terminated; no /T, no
' Runner, Controller, Supervisor or maintenance receiver process is targeted.
Option Explicit
On Error Resume Next
Sub Deny()
 WScript.Echo "WATCHDOG_ROTATION_DENIED"
 WScript.Quit 5
End Sub
Function PidOk(value)
 PidOk=False
 If Not IsNumeric(value) Then Exit Function
 Err.Clear
 Dim number
 number=CLng(value)
 If Err.Number<>0 Then Exit Function
 PidOk=(number>0)
End Function
Function OnlyProcess(service,pid)
 Dim rows,one
 Err.Clear
 Set rows=service.ExecQuery("SELECT ProcessId,ParentProcessId,CreationDate,ExecutablePath,CommandLine,SessionId FROM Win32_Process WHERE ProcessId=" & CStr(pid))
 If Err.Number<>0 Then Set OnlyProcess=Nothing : Exit Function
 If rows.Count<>1 Or Err.Number<>0 Then Set OnlyProcess=Nothing : Exit Function
 For Each one In rows
  Set OnlyProcess=one
 Next
 If Err.Number<>0 Then Set OnlyProcess=Nothing
End Function
Function OwnerSid(item)
 Err.Clear
 Dim sid,code
 sid=""
 code=item.GetOwnerSid(sid)
 If Err.Number<>0 Or code<>0 Then OwnerSid="" Else OwnerSid=CStr(sid)
End Function
Function Created(item)
 Err.Clear
 Dim stringValue,re
 stringValue=CStr(item.CreationDate)
 If Err.Number<>0 Then Created="" : Exit Function
 Set re=New RegExp
 re.Pattern="^[0-9]{14}\.[0-9]{6}[+-][0-9]{3}$"
 If Not re.Test(stringValue) Then stringValue=""
 Created=stringValue
End Function
Function AgeSeconds(value)
 Err.Clear
 Dim timeValue,dateTime
 Set dateTime=CreateObject("WbemScripting.SWbemDateTime")
 dateTime.Value=value
 timeValue=dateTime.GetVarDate
 If Err.Number<>0 Then AgeSeconds=-1 : Exit Function
 AgeSeconds=DateDiff("s",timeValue,Now())
 If Err.Number<>0 Then AgeSeconds=-1
End Function
' WMI command-line quoting differs by Windows launcher. Accept only exact
' Node executable and exactly one exact Watchdog script argument, with or
' without surrounding quotes and arbitrary inter-token spaces. No flags.
Function ExactWatchdogArgs(binary,script,raw)
 Dim line,first,tail
 line=LCase(Trim(Replace(CStr(raw),vbTab," ")))
 first=Chr(34) & LCase(binary) & Chr(34)
 If Left(line,Len(first))=first Then
  tail=Trim(Mid(line,Len(first)+1))
 ElseIf Left(line,Len(LCase(binary)))=LCase(binary) Then
  tail=Trim(Mid(line,Len(binary)+1))
 Else
  ExactWatchdogArgs=False
  Exit Function
 End If
 ExactWatchdogArgs=(tail=(Chr(34) & LCase(script) & Chr(34)) Or tail=LCase(script))
End Function
' Exact token sequence for the two fixed Node child commands. No flags,
' extra arguments, alternate executable, or arbitrary caller-supplied path.
Function ExactChildArgs(binary,script,arg,raw)
 Dim re,normalized
 Set re=New RegExp
 re.Pattern=" +"
 re.Global=True
 normalized=re.Replace(LCase(Trim(Replace(Replace(CStr(raw),vbTab," "),"/","\")))," ")
 Dim q
 q=Chr(34)
 ExactChildArgs=False
 Dim binToken,scriptToken,argToken
 For Each binToken In Array(LCase(binary),q & LCase(binary) & q)
  For Each scriptToken In Array(LCase(script),q & LCase(script) & q)
   For Each argToken In Array(LCase(arg),q & LCase(arg) & q)
    If normalized=binToken & " " & scriptToken & " " & argToken Then ExactChildArgs=True
   Next
  Next
 Next
End Function
' Fixed paths and arguments contain no whitespace. Only exact tokens,
' optionally individually quoted, are accepted for this recovery child.
Function ExactRecoveryArgs(binary,script,mode,originalId,sourceSha,raw)
 Dim re,normalized,tokens,expected,i,q
 ExactRecoveryArgs=False
 If IsNull(raw) Then Exit Function
 Set re=New RegExp
 re.Pattern=" +"
 re.Global=True
 normalized=re.Replace(LCase(Trim(Replace(Replace(CStr(raw),vbTab," "),"/","\")))," ")
 tokens=Split(normalized," ")
 expected=Array(LCase(binary),LCase(script),LCase(mode),"--request-id",LCase(originalId),"--source-sha",LCase(sourceSha))
 If UBound(tokens)<>UBound(expected) Then Exit Function
 q=Chr(34)
 For i=0 To UBound(expected)
  If tokens(i)<>expected(i) And tokens(i)<>q & expected(i) & q Then Exit Function
 Next
 If Err.Number<>0 Then Exit Function
 ExactRecoveryArgs=True
End Function
Function ChildOf(child,parent)
 ChildOf=False
 Dim cb,pb,cs,ps
 Err.Clear
 cb=Created(child)
 pb=Created(parent)
 cs=OwnerSid(child)
 ps=OwnerSid(parent)
 If cb="" Or pb="" Or cs="" Or ps="" Then Exit Function
 If Right(cb,4)<>Right(pb,4) Or Left(cb,21)<Left(pb,21) Then Exit Function
 If cs<>ps Or CStr(child.SessionId)<>CStr(parent.SessionId) Then Exit Function
 If CLng(child.ParentProcessId)<>CLng(parent.ProcessId) Or Err.Number<>0 Then Exit Function
 ChildOf=True
End Function
Dim installerMode,recoveryMode
 installerMode=False
 recoveryMode=False
If WScript.Arguments.Count=8 Then
 If UCase(CStr(WScript.Arguments(0)))<>"ATTEST_RECOVERY" Then Deny
 recoveryMode=True
ElseIf WScript.Arguments.Count=6 Then
 If UCase(CStr(WScript.Arguments(0)))<>"ATTEST_INSTALLER" Then Deny
 installerMode=True
ElseIf WScript.Arguments.Count=2 Then
 If UCase(CStr(WScript.Arguments(0)))<>"PROBE" And UCase(CStr(WScript.Arguments(0)))<>"ACTIVATE" And UCase(CStr(WScript.Arguments(0)))<>"ATTEST" Then Deny
Else
 Deny
End If
If Not PidOk(WScript.Arguments(1)) Then Deny
Dim svc,watch,guardian,watchPid,guardianPid,nodePath,scriptPath
Dim startupPath,cmdExpected,watchBorn,guardianBorn,watchSid,guardianSid,elapsed,rc
watchPid=CLng(WScript.Arguments(1))
Err.Clear
Set svc=GetObject("winmgmts:\\.\root\cimv2")
If Err.Number<>0 Then Deny
Set watch=OnlyProcess(svc,watchPid)
If watch Is Nothing Then Deny
nodePath="e:\zgmini\runtime\node.exe"
scriptPath="e:\zgmini\automation\pc-watchdog\runner-watchdog.mjs"
cmdExpected=Chr(34) & nodePath & Chr(34) & " " & Chr(34) & scriptPath & Chr(34)
If LCase(Replace(CStr(watch.ExecutablePath),"/","\"))<>nodePath Then Deny
If Not ExactWatchdogArgs(nodePath,scriptPath,watch.CommandLine) Then Deny
watchBorn=Created(watch)
watchSid=OwnerSid(watch)
If watchBorn="" Or watchSid="" Then Deny
elapsed=AgeSeconds(watchBorn)
' Guardian resets its restart counter after 600 seconds of normal Watchdog
' runtime. A younger process must not be rotated.
If Not installerMode And Not recoveryMode And UCase(CStr(WScript.Arguments(0)))<>"ATTEST" And elapsed<600 Then Deny
If Not PidOk(watch.ParentProcessId) Then Deny
guardianPid=CLng(watch.ParentProcessId)
Set guardian=OnlyProcess(svc,guardianPid)
If guardian Is Nothing Then Deny
If Right(LCase(Replace(CStr(guardian.ExecutablePath),"/","\")),12)<>"\wscript.exe" Then Deny
startupPath=LCase(CreateObject("WScript.Shell").ExpandEnvironmentStrings("%APPDATA%")) & "\microsoft\windows\start menu\programs\startup\zgmini_pc_control.vbs"
If InStr(LCase(CStr(guardian.CommandLine)),startupPath)=0 Then Deny
guardianBorn=Created(guardian)
guardianSid=OwnerSid(guardian)
If guardianBorn="" Or guardianSid<>watchSid Or guardianBorn>watchBorn Then Deny
If CStr(guardian.SessionId)<>CStr(watch.SessionId) Then Deny
If Err.Number<>0 Then Deny
' New read-only recovery-child attestation. No rotation or process effect.
' Verify the exact staged program, request, source, mode and living ancestry.
If recoveryMode Then
 Dim recoveryChild,recoveryWorker,stageId,originalId,sourceSha,mode,recoveryPattern,recoveryPath,recoveryWorkerPath
 If Not PidOk(WScript.Arguments(2)) Or Not PidOk(WScript.Arguments(3)) Then Deny
 stageId=LCase(CStr(WScript.Arguments(4)))
 originalId=LCase(CStr(WScript.Arguments(5)))
 sourceSha=LCase(CStr(WScript.Arguments(6)))
 mode=LCase(CStr(WScript.Arguments(7)))
 Set recoveryPattern=New RegExp
 recoveryPattern.Pattern="^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$"
 If Not recoveryPattern.Test(stageId) Then Deny
 recoveryPattern.Pattern="^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$"
 If Not recoveryPattern.Test(originalId) Then Deny
 recoveryPattern.Pattern="^[a-f0-9]{40}$"
 If Not recoveryPattern.Test(sourceSha) Then Deny
 If mode<>"inspect-installed-final" And mode<>"reconcile-installed" Then Deny
 Set recoveryChild=OnlyProcess(svc,CLng(WScript.Arguments(2)))
 Set recoveryWorker=OnlyProcess(svc,CLng(WScript.Arguments(3)))
 If recoveryChild Is Nothing Or recoveryWorker Is Nothing Then Deny
 If Not ChildOf(recoveryChild,recoveryWorker) Or Not ChildOf(recoveryWorker,watch) Or Not ChildOf(watch,guardian) Then Deny
 If LCase(Replace(CStr(recoveryChild.ExecutablePath),"/","\"))<>nodePath Or LCase(Replace(CStr(recoveryWorker.ExecutablePath),"/","\"))<>nodePath Then Deny
 recoveryPath="e:\zgmini\automation\pc-watchdog\recovery-lane\sources\" & stageId & "\tools\maintenance-recovery.mjs"
 recoveryWorkerPath="e:\zgmini\automation\pc-watchdog\independent-recovery-lane.mjs"
 If Not ExactRecoveryArgs(nodePath,recoveryPath,mode,originalId,sourceSha,recoveryChild.CommandLine) Then Deny
 If Not ExactChildArgs(nodePath,recoveryWorkerPath,"--poll",recoveryWorker.CommandLine) Then Deny
 If Err.Number<>0 Then Deny
 WScript.Echo "WATCHDOG_RECOVERY_CHILD_ATTESTED"
 WScript.Quit 0
End If
' Read-only extension. The Guardian checks above are unchanged; require
' the exact live installer -> recovery worker -> Watchdog chain.
If installerMode Then
 Dim installer,worker,requestId,target,pattern,installerPath,workerPath
 If Not PidOk(WScript.Arguments(2)) Or Not PidOk(WScript.Arguments(3)) Then Deny
 requestId=LCase(CStr(WScript.Arguments(4)))
 target=LCase(CStr(WScript.Arguments(5)))
 Set pattern=New RegExp
 pattern.Pattern="^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$"
 If Not pattern.Test(requestId) Then Deny
 pattern.Pattern="^[a-f0-9]{40}$"
 If Not pattern.Test(target) Then Deny
 Set installer=OnlyProcess(svc,CLng(WScript.Arguments(2)))
 Set worker=OnlyProcess(svc,CLng(WScript.Arguments(3)))
 If installer Is Nothing Or worker Is Nothing Then Deny
 If Not ChildOf(installer,worker) Or Not ChildOf(worker,watch) Or Not ChildOf(watch,guardian) Then Deny
 If LCase(Replace(CStr(installer.ExecutablePath),"/","\"))<>nodePath Or LCase(Replace(CStr(worker.ExecutablePath),"/","\"))<>nodePath Then Deny
 installerPath="e:\zgmini\automation\pc-watchdog\recovery-lane\sources\" & requestId & "\tools\install-recovery-lane.mjs"
 workerPath="e:\zgmini\automation\pc-watchdog\independent-recovery-lane.mjs"
 If Not ExactChildArgs(nodePath,installerPath,target,installer.CommandLine) Then Deny
 If Not ExactChildArgs(nodePath,workerPath,"--poll",worker.CommandLine) Then Deny
 If Err.Number<>0 Then Deny
 WScript.Echo "WATCHDOG_INSTALLER_ATTESTED"
 WScript.Quit 0
End If
If UCase(CStr(WScript.Arguments(0)))="PROBE" Then WScript.Echo "WATCHDOG_ROTATION_VERIFIED" : WScript.Quit 0
If UCase(CStr(WScript.Arguments(0)))="ATTEST" Then WScript.Echo "WATCHDOG_RUNTIME_ATTESTED" : WScript.Quit 0
' The WMI object was selected by exact PID+parent+creation+owner+commandline.
' Terminate this single watchdog only. Never use Taskkill /T or process tree.
Err.Clear
rc=watch.Terminate(0)
If Err.Number<>0 Or rc<>0 Then Deny
WScript.Echo "WATCHDOG_ROTATION_SIGNALLED"
WScript.Quit 0
