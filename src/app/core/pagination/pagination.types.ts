export interface Pagination {
    length: number;
    size: number;
    page: number;
    lastPage: number;
}

export const PaginationData: Pagination = {
    length: 0,
    size: 0,
    page: 1,
    lastPage: 1,
};
