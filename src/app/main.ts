// En premier : le quiz lit `?jour=N` dans l'adresse avant que le routeur ne la réécrive.
import './quiz/clock';
import { mount } from 'svelte';
import './theme.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
