using UnrealBuildTool;
using System.Collections.Generic;

public class WarsawUE5EditorTarget : TargetRules
{
    public WarsawUE5EditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_4;
        ExtraModuleNames.Add("WarsawUE5");
    }
}
