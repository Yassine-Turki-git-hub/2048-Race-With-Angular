import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.gard';
import { PlayComponent } from './pages/play.component/play.component';
import { LoginComponent } from './pages/login.component/login.component';
import { RegisterComponent } from './pages/register.component/register.component';
import { ProfileComponent } from './pages/profile.component/profile.component';

export const routes: Routes = [
  { path: '', redirectTo: 'play', pathMatch: 'full' },
  { path: 'play', component: PlayComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
];