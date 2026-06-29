import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { fuseAnimations } from "@fuse/animations";
import { FuseUtilsService } from "@fuse/services/utils";
import { PasswordValidation } from "app/core/helpers/password-validator";
import { LocalStorageService } from "app/core/local/local-storage.service";
import { UserService } from "app/core/user/user.service";
import { environment } from "environments/environment";
import { Subject, takeUntil } from "rxjs";

@Component({
  standalone: false,
  selector: "profile",
  templateUrl: "./profile.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: fuseAnimations,
})
export class ProfileComponent implements OnInit, OnDestroy {
  userId = "";
  isLoading: boolean = false;
  isChangePassword: boolean = false;
  selectedFile: File;
  userProfileFormGroup: FormGroup;
  changePasswordFormGroup: FormGroup;
  selectedImage: string = "";
  imgPath = environment.uploadPath;
  roles: ["a", "b"];
  isSuperAdmin: boolean = true;
  imageError = false;
  private _unsubscribeAll: Subject<any> = new Subject<any>();

  constructor(
    private _changeDetectorRef: ChangeDetectorRef,
    private _formBuilder: FormBuilder,
    private _localService: LocalStorageService,
    private _userService: UserService,
    private _utilService: FuseUtilsService,
  ) { }

  ngOnInit(): void {
    // user profile form
    this.userProfileFormGroup = this._formBuilder.group({
      avatar: [""],
      first_name: ["", Validators.required],
      last_name: ["", Validators.required],
      email: [
        { value: "", disabled: true },
        [Validators.required, Validators.email],
      ],
      contact_no: ["", Validators.pattern("^[0-9]{10}$")],
      role_id: [null],
    });

    this.changePasswordFormGroup = this._formBuilder.group(
      {
        currentPassword: ["", [Validators.required, Validators.minLength(8)]],
        newPassword: ["", [Validators.required, Validators.minLength(8)]],
        confirmPassword: ["", [Validators.required, Validators.minLength(8)]],
      },
      {
        validator: PasswordValidation.MatchPassword,
      },
    );

    this.getUserData();

    // Get the Role list
    // this._masterService.getRoles().subscribe((data: any) => {
    //     this.roles = data.roles;
    //     this._changeDetectorRef.markForCheck();
    // });
  }

  getUserData(): void {
    const userInfo: any = this._localService.getItem("user");
    this.userProfileFormGroup.patchValue(userInfo);
    this.selectedImage =
      userInfo.profileImgUrl?.length > 0
        ? (
          userInfo.profileImgUrl.startsWith('http')
            ? userInfo.profileImgUrl
            : this.imgPath + userInfo.profileImgUrl
        )
        : userInfo.avatar?.length > 0
          ? (
            userInfo.avatar.startsWith('http')
              ? userInfo.avatar
              : this.imgPath + 'profile/' + userInfo.avatar
          )
          : '';
    console.log('this.selectedImage: ', this.selectedImage);
    if (userInfo.role_id) {
      this.isSuperAdmin = false;
    }
    this._changeDetectorRef.markForCheck();
  }

  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next(null);
    this._unsubscribeAll.complete();
  }

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------

  onFileUpload(event): void {
    this.selectedFile = event.target.files[0];

    const imageSize = this.selectedFile.size;
    if (imageSize > 1024000) {
    }

    const allowedExtension = ["jpeg", "jpg", "png"];
    const mimeType = this.selectedFile.type.split("/")[1];
    if (!allowedExtension.includes(mimeType)) {
      this._utilService.onError("Please select only JPEG/JPG/PNG file");
      this._changeDetectorRef.markForCheck();
      return;
    }

    const readers = new FileReader();
    readers.readAsDataURL(this.selectedFile);
    this.OnUploadFile();
  }

  OnUploadFile(): void {
    const uploadFormData = new FormData();
    uploadFormData.append("file", this.selectedFile);
    this._userService
      .uploadImage(uploadFormData)
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data: any) => {
        this.selectedImage = data.picture;
        // Get existing user from localStorage
        const user = this._localService.getItem('user');
        // Update only profileImgUrl
        user.profileImgUrl = data.profileImgUrl;
        console.log('data.profileImgUrl: ', data.profileImgUrl);
        // Save back to localStorage
        this._localService.setItem('user', user);
        this._changeDetectorRef.markForCheck();
      });
  }

  deleteImage(): void {
    this._userService
      .deleteImage({ fileName: this.selectedImage })
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data: any) => {
        this._changeDetectorRef.markForCheck();
      });
    this.selectedImage = "";
  }

  updateProfile(): void {
    if (this.userProfileFormGroup.invalid) {
      return;
    }
    // Get the user form data
    const formData = this.userProfileFormGroup.getRawValue();
    this.isLoading = true;
    formData.avatar = this.selectedImage;
    this._userService
      .update(formData)
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data: any) => {
        if (data.status === 200) {
          this._localService.setItem("user", data.data);
          this._changeDetectorRef.markForCheck();
          this.isLoading = false;
          this._utilService.onSuccess("Profile updated successfully.");
        } else {
          this.isLoading = false;
          this._utilService.onError(data.message);
        }
      });
  }

  changePassword(): void {
    if (this.changePasswordFormGroup.invalid) {
      return;
    }

    // Get the user form data
    const formData = this.changePasswordFormGroup.getRawValue();

    this.isLoading = true;
    this._userService
      .changePassword(formData)
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe(
        () => {
          this._changeDetectorRef.markForCheck();
          this.isLoading = false;
          this._utilService.onSuccess(
            "Password has been changed successfully.",
          );
          this.isChangePassword = false;
          this.changePasswordFormGroup.reset();
          this.changePasswordFormGroup.enable();
        },
        ({ error }) => {
          this._utilService.onError(error.message);
          this.isLoading = false;
          // this.changePasswordFormGroup.reset();
          this.changePasswordFormGroup.enable();
        },
      );
  }

  onPhoneNumberInput(event: any): void {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.slice(0, 10);
      this.userProfileFormGroup.get("contact_no")?.setValue(input.value);
    }
  }

  stopScrollingWheel(e): any {
    return e.target.blur();
  }
  getInitials(): string {
    const first =
      this.userProfileFormGroup.get('first_name')?.value?.charAt(0) || '';

    const last =
      this.userProfileFormGroup.get('last_name')?.value?.charAt(0) || '';

    return (first + last).toUpperCase();
  }
}
