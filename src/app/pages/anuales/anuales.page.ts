import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';

@Component({
  selector: 'app-anuales',
  templateUrl: './anuales.page.html',
  styleUrls: ['./anuales.page.scss'],
  standalone: true,
  imports: [SHARED_IONIC_COMPONENTS, CommonModule, FormsModule]
})
export class AnualesPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
