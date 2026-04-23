import { Injectable } from '@angular/core';
import {
    ActivatedRouteSnapshot,
    Resolve,
    RouterStateSnapshot
} from '@angular/router';
import { Pagination } from 'app/core/pagination/pagination.types';
import { Observable } from 'rxjs';
import { SystemLogService } from 'app/core/system-log/system-log.service';
import { systemLogModel } from 'app/core/system-log/system-log.model';

@Injectable({ providedIn: 'root' })
export class SystemLogResolver implements Resolve<any> {
    constructor(private _systemLogService: SystemLogService,) { }

    /**
     * Resolver
     *
     * @param _route
     * @param _state
     */
    resolve(
        _route: ActivatedRouteSnapshot,
        _state: RouterStateSnapshot
    ): Observable<{ pagination: Pagination; data: systemLogModel[] }> {
        return this._systemLogService.getSystemLogList();
    }
}
