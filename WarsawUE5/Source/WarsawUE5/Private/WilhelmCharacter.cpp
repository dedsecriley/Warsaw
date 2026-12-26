#include "WilhelmCharacter.h"
#include "Components/SkeletalMeshComponent.h"

AWilhelmCharacter::AWilhelmCharacter()
{
    PrimaryActorTick.bCanEverTick = true;

    EquippedWeaponMesh = CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("EquippedWeaponMesh"));
    EquippedWeaponMesh->SetupAttachment(GetMesh(), WeaponSocketName);
    EquippedWeaponMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    EquippedWeaponMesh->SetVisibility(false);
}

void AWilhelmCharacter::EquipWeaponProfile(EWeaponGripProfile NewProfile, USkeletalMesh* WeaponAsset)
{
    CurrentGripProfile = NewProfile;
    LeftHandIKAlpha = (NewProfile == EWeaponGripProfile::TwoHanded || NewProfile == EWeaponGripProfile::Heavy) ? 1.0f : 0.0f;

    if (NewProfile == EWeaponGripProfile::Unarmed || WeaponAsset == nullptr)
    {
        EquippedWeaponMesh->SetSkeletalMesh(nullptr);
        EquippedWeaponMesh->SetVisibility(false);
        return;
    }

    EquippedWeaponMesh->SetSkeletalMesh(WeaponAsset);
    EquippedWeaponMesh->AttachToComponent(GetMesh(), FAttachmentTransformRules::SnapToTargetNotIncludingScale, WeaponSocketName);
    EquippedWeaponMesh->SetVisibility(true);
}
