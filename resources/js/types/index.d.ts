export interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    roles: string[];
    email_verified_at?: string;
}

export type Branding = {
    site_name: string;
    company_name: string;
    tagline?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    primary_color: string;
    logo_url?: string | null;
    favicon_url?: string | null;
};

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
    branding: Branding;
    flash: {
        success?: string | null;
        error?: string | null;
    };
};
