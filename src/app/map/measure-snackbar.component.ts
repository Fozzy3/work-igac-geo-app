import { Component, Inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';

@Component({
  selector: 'app-measure-snackbar',
  template: `
    <div class="snackbar-content">
      <div class="text" [innerHTML]="data.message"></div>
      <button class="close-btn" (click)="ref.dismiss()">✖</button>
    </div>
  `,
  styles: [`
    .snackbar-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #fff;
      font-size: .9rem;
    }
    .text {
      flex: 1;
      padding-right: .5rem;
    }
    .close-btn {
      background: transparent;
      border: none;
      font-size: 1.2rem;
      color: #fff;
      cursor: pointer;
      line-height: 1;
      padding: 0;
    }
  `]
})
export class MeasureSnackbarComponent {
  constructor(
    @Inject(MAT_SNACK_BAR_DATA) public data: { message: string },
    public ref: MatSnackBarRef<MeasureSnackbarComponent>
  ) {}
}
