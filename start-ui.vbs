Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
Dir = FSO.GetParentFolderName(WScript.ScriptFullName)
ExePath = Dir & "\nodebridge.exe"

If Not FSO.FileExists(ExePath) Then
    MsgBox "未找到 nodebridge.exe，请先双击 build.bat 完成自动构建。", vbExclamation, "NodeBridge"
    WScript.Quit 1
End If

WshShell.CurrentDirectory = Dir
WshShell.Run """" & ExePath & """ ui", 0, False
