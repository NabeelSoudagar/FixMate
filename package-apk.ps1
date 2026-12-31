$ErrorActionPreference='Stop'
$env:JAVA_HOME=(Get-ChildItem "$HOME\.antigravity-ide\extensions\redhat.java*\jre\*" | Select-Object -Last 1).FullName
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$sdk="$env:LOCALAPPDATA\Android\Sdk"
$b="$sdk\build-tools\36.0.0"
$jar="$sdk\platforms\android-36\android.jar"
New-Item -ItemType Directory -Force build | Out-Null
function Invoke-BuildStep($exe) {
 & $exe @args
 if($LASTEXITCODE){throw "$exe failed"}
}
Copy-Item $jar build/android.jar -Force; $jar=(Resolve-Path build/android.jar).Path; Invoke-BuildStep javac --release 8 -cp $jar -d build shell/Main.java
$classes=(Get-ChildItem build/com/fixmate/demo/*.class).FullName
Invoke-BuildStep "$b\d8.bat" --lib $jar --min-api 26 --output build @classes
if(!(Test-Path demo.jks)){Invoke-BuildStep keytool -genkeypair -keystore demo.jks -storepass fixmate -keypass fixmate -alias demo -dname CN=FixMate -keyalg RSA -validity 3650}
Invoke-BuildStep "$b\aapt2.exe" link -I $jar --manifest shell/AndroidManifest.xml -o build/base.apk
Copy-Item dist build/assets -Recurse -Force; Push-Location build
try {Invoke-BuildStep jar uf base.apk classes.dex assets} finally {Pop-Location}
Invoke-BuildStep "$b\zipalign.exe" -f 4 build/base.apk build/aligned.apk
Invoke-BuildStep "$b\apksigner.bat" sign --ks demo.jks --ks-pass pass:fixmate --out FixMate.apk build/aligned.apk
Invoke-BuildStep "$b\apksigner.bat" verify --verbose FixMate.apk
