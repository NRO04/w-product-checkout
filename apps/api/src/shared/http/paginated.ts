export interface Pagination {
  total: number;
  limit: number;
  offset: number;
}

/** Tells the response interceptor to send the items as `data` and the rest in `meta`. */
export class Paginated<T> {
  constructor(
    readonly items: T[],
    readonly pagination: Pagination,
  ) {}
}
