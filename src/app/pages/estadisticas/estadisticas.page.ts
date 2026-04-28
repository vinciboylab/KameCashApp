import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SHARED_IONIC_COMPONENTS } from 'src/app/ionic-components.config';

@Component({
  selector: 'app-estadisticas',
  templateUrl: './estadisticas.page.html',
  styleUrls: ['./estadisticas.page.scss'],
  standalone: true,
  imports: [SHARED_IONIC_COMPONENTS, CommonModule, FormsModule]
})
export class EstadisticasPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
