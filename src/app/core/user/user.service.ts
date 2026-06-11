import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
    BehaviorSubject,
    map,
    Observable,
    of,
    ReplaySubject,
    switchMap,
    take,
    tap,
    throwError,
} from 'rxjs';
import { User } from 'app/core/user/user.types';
import { Router } from '@angular/router';
import { environment } from 'environments/environment';
import { Constants } from 'app/shared/constants';
import { Pagination } from '../pagination/pagination.types';
import { LocalStorageService } from '../local/local-storage.service';
import { MasterService } from '../master.service';

@Injectable({
    providedIn: 'root',
})
export class UserService {
    pageSize: any = Constants.pageLimit;
    timezone: BehaviorSubject<string> = new BehaviorSubject('');
    private _user: ReplaySubject<User> = new ReplaySubject<User>(1);
    private _seller: ReplaySubject<User> = new ReplaySubject<User>(1);

    // Private
    private _pagination: BehaviorSubject<Pagination | null> = new BehaviorSubject(
        null
    );
    private _users: BehaviorSubject<User[] | null> = new BehaviorSubject(null);
    private userD;
    /**
     * Constructor
     */
    constructor(
        private _httpClient: HttpClient,
        private _localService: LocalStorageService,
        private _router: Router,
        private _masterService: MasterService
    ) {
        this.user$.subscribe((user: any) => {
            this.userD = user;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Getter for pagination
     */
    get pagination$(): Observable<Pagination> {
        return this._pagination.asObservable();
    }

    /**
     * Getter for customers
     */
    get users$(): Observable<User[]> {
        return this._users.asObservable();
    }

    get user$(): Observable<User> {
        return this._user.asObservable();
    }

    get seller$(): Observable<User> {
        return this._seller.asObservable();
    }


    /**
     * Setter & getter for user
     *
     * @param value
     */
    set user(value: User) {
        // Store the value
        this._user.next(value);
        this._localService.setItem('user', value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the current logged in user data
     */
    get(): Observable<User> {
        this.user = this._localService.getItem('user');
        this._user.next(this._localService.getItem('user'));
        if (!this._localService.getItem('user')) {
            this._router.navigate(['/sign-in']);
        }
        return of(this._localService.getItem('user'));
    }

    /**
     * Update the user
     *
     * @param user
     */

    update(formData: User): Observable<any> {
        const obj = {
            first_name: formData.first_name,
            last_name: formData.last_name,
            email: formData.email,
            contact_no: formData.contact_no,
            business_address: formData.business_address,
            avatar: formData.avatar,
        };
        return this._masterService
            .patch('/users/update-user/' + this.userD.id, obj)
            .pipe(
                map((response: any) => {
                    this._user.next(response.data);
                    return response;
                })
            );
    }

    /**
     * Update user profile image
     *
     * @param obj
     */
    uploadImage(obj): Observable<any> {
        return this._httpClient.post(
            environment.apiBaseUrl + '/users/profile/upload-image',
            obj
        );
    }

    deleteImage(obj): Observable<any> {
        return this._httpClient.post(
            environment.apiBaseUrl + '/users/profile/delete-image',
            obj
        );
    }

    /**
     * Update user password
     *
     * @param obj
     */

    changePassword(formData): any {
        const obj = {
            userId: this.userD.id,
            password: formData.newPassword,
            oldpassword: formData.currentPassword,
        };
        return this._httpClient
            .post(environment.apiBaseUrl + '/auth/change-password', obj)
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    /**
     * Get customers
     *
     *
     * @param page
     * @param size
     * @param sort
     * @param order
     * @param search
     */
    getUsers(
        page: number = 1,
        size: number = this.pageSize,
        sort: string = 'first_name',
        order: 'asc' | 'desc' | '' = 'asc',
        search: string = '',
        filterQuery: any = {},
        countBasedFilter = {}
    ): Observable<{ pagination: Pagination; data: User[] }> {
        return this._httpClient
            .get<{ pagination: Pagination; data: User[] }>(
                environment.apiBaseUrl + '/users',
                {
                    params: {
                        page: page,
                        limit: size,
                        sortBy: `${sort}:${order || 'desc'}`,
                        search,
                        ...filterQuery,
                        ...countBasedFilter
                    },
                }
            )
            .pipe(
                tap((response) => {
                    this._pagination.next(response.pagination);
                    this._users.next(response.data);
                })
            );
    }

    /**
     * Get Premises User
     *
     *
     * @param page
     * @param size
     * @param sort
     * @param order
     * @param search
     */
    getPremisesUsers(
        page: number = 1,
        size: number = this.pageSize,
        sort: string = 'first_name',
        order: 'asc' | 'desc' | '' = 'asc',
        search: string = '',
        filterQuery: any = {}
    ): Observable<{ pagination: Pagination; data: User[] }> {
        return this._httpClient
            .get<{ pagination: Pagination; data: User[] }>(
                environment.apiBaseUrl + '/users',
                {
                    params: {
                        page: page,
                        limit: size,
                        sortBy: `${sort}:${order || 'desc'}`,
                        search,
                        isPremisesUser: true,
                        ...filterQuery,
                    },
                }
            )
            .pipe(
                tap((response) => {
                    this._pagination.next(response.pagination);
                    this._users.next(response.data);
                })
            );
    }
    /**
     * Activate / deactivate the user
     *
     * @params userId
     */
    changeSellerStatus(id, action_type): any {
        const obj = {
            action_type,
        };
        return this._httpClient
            .post(environment.apiBaseUrl + '/users/' + id, obj)
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    /**
     * Delete the user
     *
     * @params userId
     */
    deleteSeller(userId): any {
        return this._masterService
            .delete('/users/delete-user/' + userId
            )
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    /**
     * Get the user by Id
     */
    getUserById(id: string): any {
        return this._httpClient.get<User>(environment.apiBaseUrl + '/users/' + id);
    }


    getSellerById(id: string): Observable<User> {
        return this._users.pipe(
            take(1),
            map((users) => {
                // Find the contact
                const user = users.find(item => item._id === id) || null;

                // Update the contact
                this._seller.next(user);

                // Return the contact
                return user;
            }),
            switchMap(user =>

                // if (!user) {
                //     return throwError('Could not found user with id of ' + id + '!');
                // }

                of(user)
            )
        );
    }
    clearSeller(): void {
        this._seller.next(null);
    }

    /**
     * Add Update role
     */
    addUser(formData: User): Observable<User> {
        return this._masterService
            .post('/users/create-user',
                formData
            )
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        const users = this._users.getValue();
                        this._users.next([response.data, ...users]);
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    /**
     *  Update role
     */
    updateUser(userId: string, formData: User): Observable<User> {
        return this._masterService
            .patch('/users/update-user/' + userId, formData)
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        const users = this._users.getValue();
                        // Find the index of the updated user
                        const index = users.findIndex(user => user._id === userId);

                        if (index !== -1) {
                            users[index] = { ...users[index], ...response.data };
                            this._users.next([...users]);
                        }
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    getAllUser(): Observable<User> {
        return this._httpClient
            .get<User>(environment.apiBaseUrl + '/users/get-all/active')
            .pipe(
                switchMap((response: any) => {
                    if (response.status === 200) {
                        return of(response);
                    } else {
                        return throwError(response);
                    }
                })
            );
    }

    getAllUsers(): any {
        return this._httpClient.get<User>(
            environment.apiBaseUrl + '/users/get-all-user'
        );
    }

    sallerNameList(): any {
        return this._httpClient.get(environment.apiBaseUrl + '/users/get-all-seller-list');
    }

    /**
     * Get seller details by id
     */
    getSellerDetailsById(sellerId: string): Observable<User> {
        return this._httpClient.get<User>(
            environment.apiBaseUrl + '/users/seller-details/' + sellerId
        );
    }

    /**
     * Transform avatar URL to use primary color instead of green
     * Converts background color from 084f08 (green) to 1e3a8a (primary blue)
     */
    transformAvatarUrl(profileImgUrl: string): string {
        if (!profileImgUrl) {
            return profileImgUrl;
        }
        // Replace green background color with primary color
        return profileImgUrl.replace(/background=084f08/gi, 'background=1e3a8a');
    }
}
