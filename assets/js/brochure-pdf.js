(function () {
	'use strict';

	var BORDER_COLOR = (window.brochureDownload && window.brochureDownload.borderColor) || '#DFA25F';

	// A4 dimensions in mm.
	var PAGE_W = 210;
	var PAGE_H = 297;
	var HALF_W = PAGE_W / 2; // 105mm per brochure.
	var BORDER_LINE_W = 0.5;
	var BORDER_INSET = 2; // mm inset from page edge.

	/**
	 * Capture a DOM element via html2canvas.
	 * Uses onclone callback to fix SVG masks in the cloned DOM
	 * so the oval image renders correctly.
	 */
	function captureElement(element) {
		return html2canvas(element, {
			scale: 2,
			useCORS: true,
			allowTaint: true,
			backgroundColor: '#ffffff',
			logging: false,
			onclone: function (clonedDoc, clonedEl) {
				var win = clonedDoc.defaultView || window;

				// Stretch the cloned element to match A4 half-page ratio (297/105 = 2.829).
				// The element uses flex + space-between, so content will spread to edges.
				var elW = clonedEl.offsetWidth;
				var targetH = elW * (297 / 105);
				clonedEl.style.setProperty('min-height', targetH + 'px', 'important');

				// Fix SVG masks — replace with border-radius oval.
				var allEls = clonedEl.querySelectorAll('*');
				for (var i = 0; i < allEls.length; i++) {
					var el = allEls[i];
					var cs = win.getComputedStyle(el);
					var mask = cs.getPropertyValue('mask-image') ||
						cs.getPropertyValue('-webkit-mask-image') || '';

					if (mask && mask !== 'none' && mask.indexOf('oval') !== -1) {
						var currentW = parseFloat(cs.width);
						var currentH = parseFloat(cs.height);

						// Remove the SVG mask.
						el.style.setProperty('mask', 'none', 'important');
						el.style.setProperty('mask-image', 'none', 'important');
						el.style.setProperty('-webkit-mask', 'none', 'important');
						el.style.setProperty('-webkit-mask-image', 'none', 'important');

						// Make rectangular (80% width) for vertical oval shape.
						var ovalW = currentW * 0.8;
						el.style.setProperty('width', ovalW + 'px', 'important');
						el.style.setProperty('height', currentH + 'px', 'important');
						el.style.setProperty('object-fit', 'cover', 'important');
						el.style.setProperty('border-radius', '50%', 'important');
						el.style.setProperty('overflow', 'hidden', 'important');
						el.style.setProperty('margin-left', 'auto', 'important');
						el.style.setProperty('margin-right', 'auto', 'important');
						el.style.setProperty('display', 'block', 'important');
					}
				}
			},
		}).then(function (canvas) {
			return {
				dataUrl: canvas.toDataURL('image/png'),
				width: canvas.width,
				height: canvas.height,
			};
		});
	}

	/**
	 * Draw a brochure image into one half.
	 *
	 * @param {boolean} fillHeight When true, scale to fill full page height (page 1).
	 */
	function drawBrochure(pdf, dataUrl, imgW, imgH, offsetX, fillHeight) {
		var drawW, drawH, yOffset;

		if (fillHeight) {
			// Scale to fit width, pin content to the top (no top padding).
			drawW = HALF_W;
			drawH = (imgH / imgW) * drawW;
			yOffset = 0;

			pdf.addImage(dataUrl, 'PNG', offsetX, yOffset, drawW, drawH);
		} else {
			// Scale to fill width, keep aspect ratio, center vertically.
			drawW = HALF_W;
			drawH = (imgH / imgW) * drawW;
			yOffset = (PAGE_H - drawH) / 2;
			if (yOffset < 0) {
				yOffset = 0;
			}

			pdf.addImage(dataUrl, 'PNG', offsetX, yOffset, drawW, drawH);
		}
	}

	/**
	 * Draw border: two adjacent rectangles sharing the center line.
	 * Small inset only on outer edges, shared line at center.
	 */
	function drawBorders(pdf) {
		pdf.setDrawColor(BORDER_COLOR);
		pdf.setLineWidth(BORDER_LINE_W);

		// Left brochure border: outer left/top/bottom inset, right edge at center.
		pdf.rect(
			BORDER_INSET,
			BORDER_INSET,
			HALF_W - BORDER_INSET,
			PAGE_H - BORDER_INSET * 2
		);

		// Right brochure border: left edge at center, outer right/top/bottom inset.
		pdf.rect(
			HALF_W,
			BORDER_INSET,
			HALF_W - BORDER_INSET,
			PAGE_H - BORDER_INSET * 2
		);
	}

	/**
	 * Generate the brochure PDF.
	 */
	function generatePDF() {
		var leftProfile = document.querySelector('.left-profile');
		var rightContent = document.querySelector('.right-content');

		if ( ! leftProfile || ! rightContent) {
			return;
		}

		var btn = document.querySelector('.pdf-download');
		if (btn) {
			btn.style.pointerEvents = 'none';
			btn.style.opacity = '0.6';
		}

		Promise.all([
			captureElement(leftProfile),
			captureElement(rightContent),
		])
			.then(function (results) {
				var left = results[0];
				var right = results[1];

				var jsPDF = window.jspdf && window.jspdf.jsPDF;
				if ( ! jsPDF) {
					throw new Error('jsPDF library not loaded');
				}
				var pdf = new jsPDF({
					orientation: 'portrait',
					unit: 'mm',
					format: 'a4',
				});

				// Page 1: left-profile × 2, fill full page height.
				drawBrochure(pdf, left.dataUrl, left.width, left.height, 0, true);
				drawBrochure(pdf, left.dataUrl, left.width, left.height, HALF_W, true);
				drawBorders(pdf);

				// Page 2: right-content × 2, center vertically.
				pdf.addPage('a4', 'portrait');
				drawBrochure(pdf, right.dataUrl, right.width, right.height, 0, false);
				drawBrochure(pdf, right.dataUrl, right.width, right.height, HALF_W, false);
				drawBorders(pdf);

				pdf.save('brochure.pdf');
			})
			.catch(function (err) {
				console.error('Brochure PDF generation failed:', err);
			})
			.finally(function () {
				if (btn) {
					btn.style.pointerEvents = '';
					btn.style.opacity = '';
				}
			});
	}

	document.addEventListener('DOMContentLoaded', function () {
		var downloadBtn = document.querySelector('.pdf-download');
		if (downloadBtn) {
			downloadBtn.addEventListener('click', function (e) {
				e.preventDefault();
				generatePDF();
			});
		}
	});
})();
