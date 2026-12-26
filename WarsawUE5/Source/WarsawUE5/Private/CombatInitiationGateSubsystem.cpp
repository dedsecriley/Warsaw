#include "CombatInitiationGateSubsystem.h"

void UCombatInitiationGateSubsystem::RegisterDeliberatePlayerAttack(FName GroupId, FName RivalId)
{
    if (GroupId.IsNone())
    {
        return;
    }

    OpenGroups.Add(GroupId);

    if (!RivalId.IsNone())
    {
        FRivalMemoryRecord& Record = RivalMemory.FindOrAdd(RivalId);
        Record.PriorFights += 1;
        Record.LastEncounterTag = GroupId.ToString();
    }
}

bool UCombatInitiationGateSubsystem::CanGroupRetaliate(FName GroupId) const
{
    return OpenGroups.Contains(GroupId);
}

bool UCombatInitiationGateSubsystem::HasRivalGrudge(FName RivalId) const
{
    const FRivalMemoryRecord* Record = RivalMemory.Find(RivalId);
    return Record && Record->PriorFights > 0;
}

void UCombatInitiationGateSubsystem::CloseGroupGate(FName GroupId)
{
    OpenGroups.Remove(GroupId);
}

void UCombatInitiationGateSubsystem::ResetAllEncounters()
{
    OpenGroups.Empty();
}

FCombatGateSaveData UCombatInitiationGateSubsystem::ExportSaveData() const
{
    FCombatGateSaveData Out;
    Out.OpenGroups = OpenGroups.Array();
    Out.RivalMemory = RivalMemory;
    return Out;
}

void UCombatInitiationGateSubsystem::RestoreSaveData(const FCombatGateSaveData& Data)
{
    OpenGroups.Empty();
    for (const FName& Group : Data.OpenGroups)
    {
        OpenGroups.Add(Group);
    }
    RivalMemory = Data.RivalMemory;
}
