import type { PlatformGymOwner, SupportAccessGrant } from "../../services/platformService";

export function operationalStatusLabel(status: string): string {
  if (status === "suspended") return "Suspended";
  if (status === "active") return "Active";
  return status;
}

export function ownerContact(owner: PlatformGymOwner | null): string {
  if (!owner) return "—";
  const name = owner.full_name?.trim() || "Owner";
  const contact = owner.email || owner.phone;
  return contact ? `${name} · ${contact}` : name;
}

export function reasonIsValid(reason: string): boolean {
  return reason.trim().length > 0;
}

export function activeSupportGrants(grants: SupportAccessGrant[]): SupportAccessGrant[] {
  return grants.filter((grant) => grant.status === "active");
}

export function grantForGym(
  grants: SupportAccessGrant[],
  gymId: string,
): SupportAccessGrant | undefined {
  return activeSupportGrants(grants).find((grant) => grant.gym_id === gymId);
}
