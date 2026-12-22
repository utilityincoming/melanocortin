import './binding-figure';
import { assayView } from '../lib/assay-view';

assayView(document.querySelector<HTMLTableElement>('#binding-values')!);
