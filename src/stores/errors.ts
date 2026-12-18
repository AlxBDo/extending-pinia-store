import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription";
import { isEmpty } from "pinia-plugin-subscription/helpers";
import { useCollectionStore } from "./collection";
import ParentStore from "../plugins/parentStore";

import type { ComparisonNumber } from "../types/comparison";
import type { ErrorsState, IError, ErrorsStore } from "../types/error";

interface ErrorStoreCtx<TError extends IError = IError> {
    setError(error: TError): void
}


export const useErrorsStore = <TError extends IError = IError>(id: string) =>
    defineAStoreCtx<ErrorsStore<TError> & ErrorStoreCtx<TError>, ErrorsState<TError>>(
        id,
        (ctx) => {
            function addError(error: TError): void {
                if (!error?.id) {
                    throw new Error(`${id}Store - addError - Error: id is required`)
                }

                if (!error?.level) {
                    error.level = 1
                }

                !getById(error.id) && getStore()?.setError(error)
            }

            function getById(errorId: string): TError | undefined {
                if (!isEmpty(errorId)) {
                    return getStore()?.getError({ id: errorId }) as TError | undefined
                }
            }

            function getByLevel(value: number, comparison: ComparisonNumber = '>='): TError[] | undefined {
                return getStore()?.getErrors({ level: value } as Partial<TError>, comparison) as TError[] | undefined;
            }

            function getStore() {
                return getEnhancedStore<ErrorsStore<TError> & ErrorStoreCtx<TError> & ErrorsState<TError>>(ctx)
            }

            function hasError(level: number = 0): boolean {
                return !isEmpty(getByLevel(level))
            }


            return {
                addError,
                getById,
                getByLevel,
                /** Deprecated: Use getById instead */
                getErrorById: getById,
                /** Deprecated: Use getByLevel instead */
                getErrorsByLevel: getByLevel,
                hasError
            }
        },
        {
            overrideReset: true,
            parentsStores: [
                new ParentStore(`${id}ErrorCollectionStore`, useCollectionStore, {
                    actionsToRename: {
                        addItem: 'setError',
                        clear: 'clearErrors',
                        getItem: 'getError',
                        getItems: 'getErrors',
                        removeItem: 'removeError',
                        setItems: 'setErrors',
                        updateItem: 'updateError'
                    },
                    propertiesToRename: { items: 'errors' }
                })
            ]
        }
    )()