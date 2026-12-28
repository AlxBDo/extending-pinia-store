import StoreExtension from "../core/StoreExtension";
import { EnhancedStoreSubscriber } from "pinia-plugin-subscription/helpers";
import type { ExtendedStoreOptions } from "../types/store";
import { pluginName } from "../utils/constants";

export default new EnhancedStoreSubscriber<StoreExtension>(pluginName, StoreExtension);

declare module 'pinia-plugin-subscription/types' {
    interface StoreOptionsExtensions extends Omit<ExtendedStoreOptions, 'propertiesToRename' | 'actionsToRename'> {
    }
}