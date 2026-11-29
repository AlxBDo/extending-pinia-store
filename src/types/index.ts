import type { StateTree } from "pinia";
import type { Comparison } from "../types/comparison";
import type { ParentStore as ParentStoreType } from "../types/plugin";
import type ParentStore from "../plugins/parentStore"
import type { ParentStoreOptions } from "../types/store";


export type {
    ExtendedStore,
    ExtendedStoreOptions,
    ParentStoreOptions
} from "./store";

/**
 * Stores
 */
export type { ExtendedStoreInstance } from "./store";
export type { CollectionState, CollectionStoreInstance, CollectionStoreMethods, SearchCollectionCriteria } from "../types/collection";
export type { Comparison };
export type { ComparisonNumber, ComparisonString } from "./comparison";
export type {
    ContactInformation,
    ContactInformationState,
    ContactInformationStore,
    ContactInformationStoreInstance,
    ContactInformationStoreState,
    ContactInformationValue
} from "../types/contactInformation";
export type { ErrorsState, ErrorsStore, ErrorsStoreInstance, IError } from "../types/error";
export type { IdentityGetters, IdentityState, IdentityStore, IdentityStoreInstance } from "../types/identity";
export type { ResourceId, ResourceIdStore, ResourceIdStoreInstance } from "../types/resourceId";
export type { WebUserState, WebUserStore, WebUserStoreInstance } from "../types/webuser";


/**
 * Utils
 */
/**
 * Creates a new instance of the ParentStore class, wrapping the provided store instance.
 * @param id The unique identifier for the parent store.
 * @param store The store instance to be wrapped by the parent store.
 * @param storeOptions Optional configuration options for the parent store.
 * @returns A new instance of the ParentStore class.
 * @see ParentStore
 */
export declare function createParentStore<TStore extends object = Record<string, never>, TState extends StateTree = StateTree>(id: string, store: ParentStoreType<TStore, TState>, storeOptions?: ParentStoreOptions): ParentStore<TStore, TState>;
export declare const PLUGIN_NAME: string;
export declare function arrayObjectFindAllBy<T extends object>(arrayOfObject: T[], findBy: Partial<T>, comparison?: Comparison): T[];
export declare function arrayObjectFindBy<T extends object>(arrayOfObject: T[], findBy: Partial<T>): T | undefined;