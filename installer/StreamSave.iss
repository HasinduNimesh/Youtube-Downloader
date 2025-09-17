[Setup]
AppName=StreamSave
AppVersion=1.0.0
AppPublisher=StreamSave
DefaultDirName={pf}\StreamSave
DefaultGroupName=StreamSave
DisableDirPage=no
DisableProgramGroupPage=no
OutputDir=Output
OutputBaseFilename=StreamSave-Setup
Compression=lzma
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
; Package everything from the portable build folder
Source: "..\StreamSave-Desktop\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion

[Icons]
Name: "{group}\StreamSave"; Filename: "{app}\StreamSave.exe"
Name: "{commondesktop}\StreamSave"; Filename: "{app}\StreamSave.exe"; Tasks: desktopicon
Name: "{group}\Uninstall StreamSave"; Filename: "{uninstallexe}"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional icons:"; Flags: unchecked

[Run]
Filename: "{app}\\StreamSave.exe"; Description: "Launch StreamSave"; Flags: nowait postinstall skipifsilent