interface Agency {
    id: string;
    name: string;
    agency_type: "supported" | string;
}

interface User {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    is_active?: boolean;
    is_staff?: boolean;
    role_type?: null | string;
    agency?: Agency;
    role?: string;
    /** Names of the privileges of their role. */
    priviledges?: string[];
    profile_picture: string | null;
    requires_2fa?: boolean;
}

interface PersonalProfile {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    profile_picture: string | null;
    is_active: boolean;
  }
  
  interface AgencyProfile {
    id: string;
    name: string;
    services_offered: string[] | null;
    postal_code: string;
    no_of_sites: number;
    no_of_active_carers: number;
    no_of_active_clients: number;
  }
