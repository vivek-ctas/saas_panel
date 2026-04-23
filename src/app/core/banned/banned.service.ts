import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'environments/environment';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { Asin, Keyword } from './banned.types';
import { Constants } from 'app/shared/constants';
import { Pagination, PaginationData } from '../pagination/pagination.types';
import { MasterService } from '../master.service';
import { LocalStorageService } from '../local/local-storage.service';

@Injectable({
    providedIn: 'root'
})
export class BannedService {
    pageSize: any = Constants.pageLimit;
    sellerId: any;
    private _pagination: BehaviorSubject<Pagination | null> = new BehaviorSubject(PaginationData);
    private _key_pagination: BehaviorSubject<Pagination | null> = new BehaviorSubject(PaginationData);
    private _asin: BehaviorSubject<Asin[] | null> = new BehaviorSubject(null);
    private _keyword: BehaviorSubject<Keyword[] | null> = new BehaviorSubject(null);
    constructor(
        private _httpClient: HttpClient,
        private _masterService: MasterService,
        private _localService: LocalStorageService,

    ) {  this.sellerId = this._localService.getItem('user').id;}
    get pagination$(): Observable<Pagination> {
        return this._pagination.asObservable();
    }
    get key_pagination$(): Observable<Pagination> {
        return this._key_pagination.asObservable();
    }

    get asin$(): Observable<Asin[]> {
        return this._asin.asObservable();
    }

    get keyword$(): Observable<Keyword[]> {
        return this._keyword.asObservable();
    }

    createAsin(asin: Asin): Observable<Asin> {
        return this._httpClient.post<Asin>(environment.apiBaseUrl + '/banned/add-asin', asin);
    }

    bannedAsin(payload: any): Observable<Asin> {
        return this._masterService.post('/banned/multiple-asin', payload);
    }

    importAsin(asin): Observable<Asin> {
        return this._httpClient.post<Asin>(environment.apiBaseUrl + '/banned/import-asin', asin);
    }

    importBrand(brand): Observable<Asin> {
        return this._httpClient.post<Asin>(environment.apiBaseUrl + '/banned/import-brand', brand);
    }

    importKeyword(keyword): Observable<Asin> {
        return this._httpClient.post<Asin>(environment.apiBaseUrl + '/banned/import-keyword', keyword);
    }

    getAsinById(id: string): Observable<Asin> {
        return this._httpClient.get<Asin>(environment.apiBaseUrl + '/banned/get-single-asin/' + id);
    }

    updateAsinById(id: string, data: any): Observable<Asin> {
        return this._masterService.put('/banned/update-asin/' + id, data);
    }

    deleteAsinById(id: string): Observable<Asin | { error: any }> {
        return this._httpClient.delete<Asin>(environment.apiBaseUrl + '/banned/delete-asin/' + id).pipe(
            catchError(err => throwError(err))
        );
    }

    asinList(
        page: number = 1,
        size: number = this.pageSize,
        sort: string = '_id',
        order: 'asc' | 'desc' | '' = 'desc',
        search: string = '',
        filterQuery: any = {}
    ): Observable<{ pagination: Pagination; data: Asin[] }> {
        return this._httpClient.get<{ pagination: Pagination; data: Asin[] }>(environment.apiBaseUrl + `/banned/get-all-asin/${this.sellerId}`,
            {
                params: {
                    page: page,
                    limit: size,
                    sortBy: `${sort}:${order || 'desc'}`,
                    search,
                    ...filterQuery,
                },
            }
        )
            .pipe(
                tap((response) => {
                    this._pagination.next(response.pagination);
                    this._asin.next(response.data);
                })
            );
    }

    createKeyword(data: any): Observable<Keyword> {
        return this._masterService.post('/banned/add-keyword', data);
    }

    getKeywordById(id: string): Observable<Keyword> {
        return this._httpClient.get<Keyword>(environment.apiBaseUrl + '/banned/get-single-keyword/' + id);
    }

    updateKeywordById(id: string, data): Observable<Keyword> {
        return this._httpClient.put<Keyword>(environment.apiBaseUrl + '/banned/update-keyword/' + id, data);
    }

    keywordList(
        page: number = 1,
        size: number = this.pageSize,
        sort: string = '_id',
        order: 'asc' | 'desc' | '' = 'desc',
        search: string = '',
        filterQuery: any = {}
    ): Observable<{ pagination: Pagination; data: Keyword[] }> {
        return this._httpClient.get<{ pagination: Pagination; data: Keyword[] }>(environment.apiBaseUrl + `/banned/get-all-keyword/${this.sellerId}`,
            {
                params: {
                    page: page,
                    limit: size,
                    sortBy: `${sort}:${order || 'desc'}`,
                    search,
                    ...filterQuery,
                },
            }
        )
            .pipe(
                tap((response) => {
                    this._key_pagination.next(response.pagination);
                    this._keyword.next(response.data);
                })
            );
    }

    deleteKeywordById(id: string): Observable<Keyword> {
        return this._httpClient.delete<Keyword>(environment.apiBaseUrl + '/banned/delete-keyword/' + id).pipe(
            catchError(err => throwError(err))
        );
    }

}
