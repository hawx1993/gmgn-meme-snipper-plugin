import { SelectionDetector, type DetectionResult } from './selectionDetector';
import { mountToolbar, unmountToolbar } from './toolbar';
import { TokenSymbolDetector } from './tokenSymbolDetector';
import { GmgnDetector } from './gmgnDetector';
import { BydfiInjector } from './bydfiInjector';

SelectionDetector.init({
  onDetected(result: DetectionResult) {
    // Immediately mount toolbar: always token mode, last button loads internally
    mountToolbar(result.address, result.chain, result.rect, 'token');
  },
  onCleared() {
    unmountToolbar();
  },
});

// Initialize token symbol detector for Twitter pages
TokenSymbolDetector.init();

// Initialize GMGN token page detector
GmgnDetector.init();

// Initialize BYDFi page injector
BydfiInjector.init();
