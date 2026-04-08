<?php
/**
 * Plugin Name: Brochure Download by devsEye
 * Plugin URI:  https://devseye.com
 * Description: Generates a printable PDF brochure from Elementor page sections (.left-profile & .right-content).
 * Version:     1.0.0
 * Author:      devsEye
 * Author URI:  https://devseye.com
 * License:     GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: brochure-download
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Main plugin class.
 */
final class Brochure_Download {

	/**
	 * Plugin version.
	 *
	 * @var string
	 */
	const VERSION = '1.0.0';

	/**
	 * Singleton instance.
	 *
	 * @var Brochure_Download|null
	 */
	private static $instance = null;

	/**
	 * Get singleton instance.
	 *
	 * @return Brochure_Download
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_assets' ) );
	}

	/**
	 * Enqueue scripts on the frontend.
	 */
	public function enqueue_assets() {
		if ( is_admin() ) {
			return;
		}

		wp_enqueue_script(
			'html2canvas',
			'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
			array(),
			'1.4.1',
			true
		);

		wp_enqueue_script(
			'jspdf',
			'https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js',
			array(),
			'2.5.1',
			true
		);

		wp_enqueue_script(
			'brochure-pdf',
			plugin_dir_url( __FILE__ ) . 'assets/js/brochure-pdf.js',
			array( 'html2canvas', 'jspdf' ),
			self::VERSION,
			true
		);

		wp_localize_script(
			'brochure-pdf',
			'brochureDownload',
			array(
				'borderColor' => sanitize_hex_color( '#DFA25F' ),
			)
		);
	}
}

Brochure_Download::get_instance();
