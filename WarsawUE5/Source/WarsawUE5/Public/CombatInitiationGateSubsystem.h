#pragma once

#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "CombatInitiationGateSubsystem.generated.h"

USTRUCT(BlueprintType)
struct FRivalMemoryRecord
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "CombatGate")
    int32 PriorFights = 0;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "CombatGate")
    FString LastEncounterTag;
};

USTRUCT(BlueprintType)
struct FCombatGateSaveData
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "CombatGate")
    TArray<FName> OpenGroups;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "CombatGate")
    TMap<FName, FRivalMemoryRecord> RivalMemory;
};

/**
 * Shared single-source-of-truth Combat Initiation Gate.
 * No NPC (police, rivals, mission enemies, reinforcements, or grudge-holders) may
 * initiate an attack on Wilhelm until Wilhelm deliberately attacks that group
 * in the current encounter.
 */
UCLASS()
class WARSAWUE5_API UCombatInitiationGateSubsystem : public UWorldSubsystem
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Warsaw|CombatGate")
    void RegisterDeliberatePlayerAttack(FName GroupId, FName RivalId = NAME_None);

    UFUNCTION(BlueprintPure, Category = "Warsaw|CombatGate")
    bool CanGroupRetaliate(FName GroupId) const;

    UFUNCTION(BlueprintPure, Category = "Warsaw|CombatGate")
    bool HasRivalGrudge(FName RivalId) const;

    UFUNCTION(BlueprintCallable, Category = "Warsaw|CombatGate")
    void CloseGroupGate(FName GroupId);

    UFUNCTION(BlueprintCallable, Category = "Warsaw|CombatGate")
    void ResetAllEncounters();

    UFUNCTION(BlueprintCallable, Category = "Warsaw|CombatGate")
    FCombatGateSaveData ExportSaveData() const;

    UFUNCTION(BlueprintCallable, Category = "Warsaw|CombatGate")
    void RestoreSaveData(const FCombatGateSaveData& Data);

private:
    TSet<FName> OpenGroups;
    TMap<FName, FRivalMemoryRecord> RivalMemory;
};
