import { createEffect, createSignal, type Accessor, type Setter } from 'solid-js';
import type { Pagination } from './pagination.types';
import { useSearchParams } from '@solidjs/router';
import { resolveSetterValue } from '../signals/setters';
import { asSingleParam } from '../utils/query-params';
import { makePersisted } from '@solid-primitives/storage';
import { buildLocalStorageKey } from '../signals/persistence/persistence.models';
import { LOCAL_STORAGE_PAGE_SIZE_KEY } from '../signals/persistence/persistence.constants';

function usePageSizePreference(defaultPageSize: number, persistKey: string) {
  const [pageSize, setPageSize] = makePersisted(createSignal(defaultPageSize), {
    name: buildLocalStorageKey(LOCAL_STORAGE_PAGE_SIZE_KEY, persistKey),
    storage: localStorage,
  });

  return {
    pageSize,
    setPageSize,
  };
}

export function createParamSynchronizedPagination({
  defaultPageIndex = 0,
  defaultPageSize = 15,
  pageIndexParamName = 'page',
  pageSizeParamName = 'pageSize',
  persistKey,
}: {
  defaultPageIndex?: number;
  defaultPageSize?: number;
  pageIndexParamName?: string;
  pageSizeParamName?: string;
  persistKey?: string;
} = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const pageSizePreference = persistKey
    ? usePageSizePreference(defaultPageSize, persistKey)
    : undefined;
  const preferredPageSize = () => pageSizePreference?.pageSize() ?? defaultPageSize;

  createEffect(() => {
    const urlPageSize = asSingleParam(searchParams[pageSizeParamName]);
    const preferred = preferredPageSize();

    if (pageSizePreference && urlPageSize == null && preferred !== defaultPageSize) {
      setSearchParams(
        {
          [pageSizeParamName]: preferred,
        },
        { replace: true },
      );
    }
  });

  const getPagination: Accessor<Pagination> = () => {
    const pageIndex = Number(asSingleParam(searchParams[pageIndexParamName]) ?? defaultPageIndex);
    const pageSize = Number(asSingleParam(searchParams[pageSizeParamName]) ?? preferredPageSize());

    return { pageIndex, pageSize };
  };

  const setPagination: Setter<Pagination> = (valueOrUpdater) => {
    const value = resolveSetterValue(valueOrUpdater, getPagination());
    if (pageSizePreference && value.pageSize !== pageSizePreference.pageSize()) {
      pageSizePreference.setPageSize(value.pageSize);
    }

    setSearchParams(
      {
        [pageIndexParamName]: value.pageIndex === defaultPageIndex ? undefined : value.pageIndex,
        [pageSizeParamName]: value.pageSize === defaultPageSize ? undefined : value.pageSize,
      },
      { replace: true },
    );
  };

  return [getPagination, setPagination] as const;
}
