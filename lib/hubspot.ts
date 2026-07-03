import { ClientInfo, SubmitResult } from "./types";

const HUBSPOT_BASE = "https://api.hubapi.com";

function token(): string {
  const t = process.env.HUBSPOT_ACCESS_TOKEN;
  if (!t) {
    throw new Error(
      "HUBSPOT_ACCESS_TOKEN is not set. Add it to your .env.local file."
    );
  }
  return t;
}

async function hsFetch(path: string, init: RequestInit = {}) {
  const res = await fetch(`${HUBSPOT_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  return res;
}

// Custom contact properties this app relies on. Standard HubSpot properties
// (firstname, lastname, email, phone, company, jobtitle, industry, website)
// already exist on every portal, so we only need to provision these.
const CUSTOM_PROPERTIES = [
  {
    name: "onboarding_goals",
    label: "Onboarding Goals",
    type: "string",
    fieldType: "textarea",
    groupName: "contactinformation",
  },
  {
    name: "onboarding_budget_range",
    label: "Onboarding Budget Range",
    type: "string",
    fieldType: "text",
    groupName: "contactinformation",
  },
  {
    name: "onboarding_timeline",
    label: "Onboarding Timeline",
    type: "string",
    fieldType: "text",
    groupName: "contactinformation",
  },
  {
    name: "onboarding_notes",
    label: "Onboarding Notes",
    type: "string",
    fieldType: "textarea",
    groupName: "contactinformation",
  },
];

let propertiesEnsured = false;

/**
 * Idempotently makes sure the custom contact properties this app writes to
 * actually exist on the connected HubSpot portal. Safe to call on every
 * request — it short-circuits after the first successful run per process,
 * and tolerates properties that already exist (409 from HubSpot).
 */
export async function ensureCustomProperties(): Promise<void> {
  if (propertiesEnsured) return;

  const existingRes = await hsFetch("/crm/v3/properties/contacts");
  if (!existingRes.ok) {
    // Don't hard-fail the conversation over this — creation will just 400
    // later with a clearer error if a property is truly missing.
    return;
  }
  const existing = await existingRes.json();
  const existingNames = new Set(
    (existing.results || []).map((p: any) => p.name)
  );

  for (const prop of CUSTOM_PROPERTIES) {
    if (existingNames.has(prop.name)) continue;
    const createRes = await hsFetch("/crm/v3/properties/contacts", {
      method: "POST",
      body: JSON.stringify(prop),
    });
    if (!createRes.ok && createRes.status !== 409) {
      const body = await createRes.text();
      console.error(`Failed to create HubSpot property ${prop.name}:`, body);
    }
  }

  propertiesEnsured = true;
}

function toHubSpotProperties(info: ClientInfo): Record<string, string> {
  const props: Record<string, string> = {};
  if (info.first_name) props.firstname = info.first_name;
  if (info.last_name) props.lastname = info.last_name;
  if (info.email) props.email = info.email;
  if (info.phone) props.phone = info.phone;
  if (info.company) props.company = info.company;
  if (info.job_title) props.jobtitle = info.job_title;
  if (info.industry) props.industry = info.industry;
  if (info.website) props.website = info.website;
  if (info.goals) props.onboarding_goals = info.goals;
  if (info.budget_range) props.onboarding_budget_range = info.budget_range;
  if (info.timeline) props.onboarding_timeline = info.timeline;
  if (info.notes) props.onboarding_notes = info.notes;
  return props;
}

/**
 * Creates a new HubSpot contact, or updates the existing one if a contact
 * with this email already exists. Returns a direct link to the record.
 */
export async function upsertContact(info: ClientInfo): Promise<SubmitResult> {
  if (!info.email) {
    return { success: false, error: "An email address is required before submitting to HubSpot." };
  }

  try {
    await ensureCustomProperties();

    const properties = toHubSpotProperties(info);

    // Look for an existing contact by email first.
    const searchRes = await hsFetch("/crm/v3/objects/contacts/search", {
      method: "POST",
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              { propertyName: "email", operator: "EQ", value: info.email },
            ],
          },
        ],
        limit: 1,
      }),
    });

    let contactId: string | undefined;
    if (searchRes.ok) {
      const searchBody = await searchRes.json();
      contactId = searchBody.results?.[0]?.id;
    }

    let contactRes: Response;
    if (contactId) {
      contactRes = await hsFetch(`/crm/v3/objects/contacts/${contactId}`, {
        method: "PATCH",
        body: JSON.stringify({ properties }),
      });
    } else {
      contactRes = await hsFetch("/crm/v3/objects/contacts", {
        method: "POST",
        body: JSON.stringify({ properties }),
      });
    }

    if (!contactRes.ok) {
      const errBody = await contactRes.text();
      return {
        success: false,
        error: `HubSpot API error (${contactRes.status}): ${errBody}`,
      };
    }

    const contactBody = await contactRes.json();
    const id = contactBody.id || contactId;
    const portalId = process.env.HUBSPOT_PORTAL_ID;
    const recordUrl = portalId
      ? `https://app.hubspot.com/contacts/${portalId}/record/0-1/${id}`
      : undefined;

    return { success: true, contactId: id, recordUrl };
  } catch (err: any) {
    return { success: false, error: err.message || "Unknown error contacting HubSpot." };
  }
}
