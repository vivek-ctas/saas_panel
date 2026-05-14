import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, NgForm, Validators, FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { FuseAlertType } from '@fuse/components/alert';
import { AuthService } from 'app/core/auth/auth.service';
import { PasswordValidation } from 'app/core/helpers/password-validator';
import { UserService } from 'app/core/user/user.service';

@Component({
    standalone: false,
    selector: 'auth-sign-up',
    templateUrl: './sign-up.component.html',
    styleUrls: ['./sign-up.component.scss'],
    encapsulation: ViewEncapsulation.None,
    animations: fuseAnimations
})
export class AuthSignUpComponent implements OnInit {
    @ViewChild('signUpNgForm') signUpNgForm: NgForm;

    alert: { type: FuseAlertType; message: string } = {
        type: 'success',
        message: ''
    };
    signUpForm: UntypedFormGroup;
    showAlert = false;

    /**
     * Constructor
     */
    constructor(
        private _authService: AuthService,
        private _formBuilder: UntypedFormBuilder,
        private _router: Router,
        private _userService: UserService
    ) {
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Create the form
        this.signUpForm = this._formBuilder.group({
            first_name: new FormControl('', Validators.required),
            last_name: new FormControl('', Validators.required),
            contact_no: new FormControl('', [
                Validators.required,
                Validators.pattern('^[0-9]{10}$') // validate 10 digit number
            ]),
            email: new FormControl('', [Validators.required, Validators.email]),
            business_address: new FormControl('', Validators.required), // Business Address
            password: new FormControl('', [PasswordValidation.PasswordPattern]),
            confirm_password: new FormControl(''),
        },
         {
            validators: PasswordValidation.PasswordMatch,
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sign up
     */
    signUp(): void {
        // Do nothing if the form is invalid
        if (this.signUpForm.invalid)
        {
            return;
        }

        // Disable the form
        this.signUpForm.disable();

        // Hide the alert initially
        this.showAlert = false;

        // Sign up
        this._authService.signUp(this.signUpForm.value)
            .subscribe(
                (response) => { // Capture the success response here
                    // Set the alert with success message
                    this.alert = {
                        type: 'success',
                        message: response.message||'You have signed up successfully!'
                    };
                    // Navigate to the confirmation required page
                    // Show the alert
                    this.showAlert = true;
                    // Optionally, reset the form if needed
                    this.signUpNgForm.resetForm();

                    // Re-enable the form if you want users to sign up again
                    this.signUpForm.enable();
                    setTimeout(() => {
                        this.showAlert = false;
                       this._router.navigateByUrl('/sign-in');
                    }, 3500);
                },
                (error) => { // Capture the error response here
                    // Re-enable the form
                    this.signUpForm.enable();

                    // Reset the form
                    // Set the alert with error message if available
                    this.alert = {
                        type: 'error',
                        message: error.error?.message || 'Something went wrong, please try again.'
                    };

                    // Show the alert
                    this.showAlert = true;

                    setTimeout(() => {
                        this.showAlert = false;
                    }, 2500);
                }
            );
    }

}
