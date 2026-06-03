import { Component, OnInit } from '@angular/core';
import { UserSessionsService } from './core/session/user-sessions.service';
// import { AuthService } from './core/auth/auth.service';

@Component({
    standalone: false,
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
    /**
     * Constructor
     */
    constructor(
        private _userSessionService: UserSessionsService,
    ) {
    }
    ngOnInit(): void {
        // setInterval(() => {
        //     return this._authService._checkToken().subscribe();
        // }, 3000);
    }
}
