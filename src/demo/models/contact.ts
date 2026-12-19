import type { ResourceId } from "../../types/resourceId";

export interface Contact extends ResourceId {
    firstname?: string;
    email?: string;
    instagram?: string;
    lastname?: string;
    mobilePhone?: string;
    twitter?: string;
}
