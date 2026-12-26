#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "WilhelmCharacter.generated.h"

UENUM(BlueprintType)
enum class EWeaponGripProfile : uint8
{
    Unarmed     UMETA(DisplayName = "Unarmed"),
    OneHanded   UMETA(DisplayName = "One-Handed (Pistol / Knife)"),
    TwoHanded   UMETA(DisplayName = "Two-Handed (Rifle / Sniper)"),
    Heavy       UMETA(DisplayName = "Heavy (Launcher / Minigun)")
};

/**
 * Wilhelm's 3D rigged playable character for UE5.
 * Uses skeletal socket attachment (hand_r_weapon_socket) and Blueprint-readable
 * EWeaponGripProfile + LeftHandIKAlpha so switching weapons visibly changes grip & posture.
 */
UCLASS()
class WARSAWUE5_API AWilhelmCharacter : public ACharacter
{
    GENERATED_BODY()

public:
    AWilhelmCharacter();

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Wilhelm|Weapon")
    USkeletalMeshComponent* EquippedWeaponMesh;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Wilhelm|Weapon")
    FName WeaponSocketName = FName("hand_r_weapon_socket");

    UPROPERTY(BlueprintReadOnly, Category = "Wilhelm|Weapon")
    EWeaponGripProfile CurrentGripProfile = EWeaponGripProfile::Unarmed;

    UPROPERTY(BlueprintReadOnly, Category = "Wilhelm|Weapon")
    float LeftHandIKAlpha = 0.0f;

    UFUNCTION(BlueprintCallable, Category = "Wilhelm|Weapon")
    void EquipWeaponProfile(EWeaponGripProfile NewProfile, USkeletalMesh* WeaponAsset);
};
