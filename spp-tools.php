<?php
/**
 * Plugin Name:       SeriousPlayPro Tools
 * Description:       Facilitator e-tools for LEGO® SERIOUS PLAY® sessions, shown with [spp_tool name="…"]. Tools run in the browser only — nothing is sent to the server. Tools: fit, planner, questions, bricks (before); timer, sharing, capture (during); report, kitcheck (after).
 * Version:           1.2.1
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Author:            SeriousPlayPro
 * License:           MIT
 * License URI:       https://opensource.org/licenses/MIT
 * Plugin URI:        https://seriousplaypro.com/contribute/github/
 * Text Domain:       spp-tools
 *
 * @package SPPTools
 */

defined( 'ABSPATH' ) || exit;

define( 'SPPT_VERSION', '1.2.1' );

/**
 * Registered tools: slug => scripts (in load order), styles and the placeholder HTML.
 * Paths are relative to this plugin folder.
 */
function sppt_tools() {
	$loading = function ( $what ) {
		return '<noscript>' . esc_html__( 'This tool needs JavaScript.', 'spp-tools' ) . '</noscript><p class="spt-loading">' . esc_html( $what ) . '</p>';
	};
	return apply_filters(
		'sppt_tools',
		array(
			'timer'     => array(
				'js'   => array( 'tools/timer/timer.js' ),
				'css'  => array( 'tools/timer/timer.css' ),
				'html' => '<div data-spp-timer>' . $loading( __( 'Loading the timer…', 'spp-tools' ) ) . '</div>',
			),
			'questions' => array(
				'js'   => array( 'tools/questions/questions-data.js', 'tools/questions/questions.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/questions/questions.css' ),
				'html' => '<div data-spp-questions>' . $loading( __( 'Loading the question bank…', 'spp-tools' ) ) . '</div>',
			),
			'sharing'   => array(
				'js'   => array( 'tools/sharing/sharing.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/sharing/sharing.css' ),
				'html' => '<div data-spp-sharing>' . $loading( __( 'Loading the sharing round helper…', 'spp-tools' ) ) . '</div>',
			),
			'fit'       => array(
				'js'   => array( 'tools/fit/fit.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/fit/fit.css' ),
				'html' => '<div data-spp-fit data-base="' . esc_url( untrailingslashit( home_url() ) ) . '">' . $loading( __( 'Loading the fit check…', 'spp-tools' ) ) . '</div>',
			),
			'planner'   => array(
				'js'   => array( 'tools/planner/planner.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/planner/planner.css' ),
				'html' => '<div data-spp-planner>' . $loading( __( 'Loading the workshop planner…', 'spp-tools' ) ) . '</div>',
			),
			'capture'   => array(
				'js'   => array( 'tools/common/store.js', 'tools/capture/capture.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/capture/capture.css' ),
				'html' => '<div data-spp-capture>' . $loading( __( 'Loading model capture…', 'spp-tools' ) ) . '</div>',
			),
			'report'    => array(
				'js'   => array( 'tools/common/store.js', 'tools/report/report.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/report/report.css' ),
				'html' => '<div data-spp-report>' . $loading( __( 'Loading the session report…', 'spp-tools' ) ) . '</div>',
			),
			'kitcheck'  => array(
				'js'   => array( 'tools/kitcheck/kitcheck.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/kitcheck/kitcheck.css' ),
				'html' => '<div data-spp-kitcheck>' . $loading( __( 'Loading the kit check-in list…', 'spp-tools' ) ) . '</div>',
			),
			'bricks'    => array(
				'js'   => array( 'tools/bricks/bricks.js' ),
				'css'  => array( 'tools/common/common.css', 'tools/bricks/bricks.css' ),
				'html' => '<div data-spp-bricks data-base="' . esc_url( untrailingslashit( home_url() ) ) . '">' . $loading( __( 'Loading the brick calculator…', 'spp-tools' ) ) . '</div>',
			),
		)
	);
}

/** Handle for a file: sppt-<file name without extension>, so shared files load once. */
function sppt_handle( $path ) {
	return 'sppt-' . sanitize_key( basename( $path, '.' . pathinfo( $path, PATHINFO_EXTENSION ) ) );
}

add_action( 'init', function () {
	// Tool cards on the Tools / Lab template show the page excerpt.
	add_post_type_support( 'page', 'excerpt' );
} );

add_action( 'wp_enqueue_scripts', function () {
	foreach ( sppt_tools() as $t ) {
		$prev = array();
		foreach ( $t['js'] as $f ) {
			if ( ! wp_script_is( sppt_handle( $f ), 'registered' ) ) {
				wp_register_script( sppt_handle( $f ), plugins_url( $f, __FILE__ ), $prev, SPPT_VERSION, true );
			}
			$prev = array( sppt_handle( $f ) );
		}
		foreach ( $t['css'] as $f ) {
			wp_register_style( sppt_handle( $f ), plugins_url( $f, __FILE__ ), array(), SPPT_VERSION );
		}
	}
	// Styles in <head> when the page uses a tool (no flash of unstyled content).
	$p = get_post();
	if ( is_singular() && $p && has_shortcode( $p->post_content, 'spp_tool' ) && preg_match_all( '/\[spp_tool[^\]]*name="?([a-z0-9-]+)/', $p->post_content, $m ) ) {
		$tools = sppt_tools();
		foreach ( array_unique( $m[1] ) as $slug ) {
			foreach ( $tools[ $slug ]['css'] ?? array() as $f ) {
				wp_enqueue_style( sppt_handle( $f ) );
			}
		}
	}
} );

add_shortcode( 'spp_tool', function ( $atts ) {
	$a     = shortcode_atts( array( 'name' => '' ), $atts, 'spp_tool' );
	$tools = sppt_tools();
	$slug  = sanitize_key( $a['name'] );
	if ( ! isset( $tools[ $slug ] ) ) {
		return current_user_can( 'edit_posts' ) ? '<p><em>' . esc_html( sprintf( 'Unknown tool "%s". Available: %s', $slug, implode( ', ', array_keys( $tools ) ) ) ) . '</em></p>' : '';
	}
	foreach ( $tools[ $slug ]['css'] as $f ) {
		wp_enqueue_style( sppt_handle( $f ) );
	}
	foreach ( $tools[ $slug ]['js'] as $f ) {
		wp_enqueue_script( sppt_handle( $f ) );
	}
	return $tools[ $slug ]['html'];
} );

/* ---- Tool stage: Before / During / After the session (shown as groups on the Tools / Lab page) ---- */

function sppt_stages() {
	return array(
		'before' => __( 'Before the session', 'spp-tools' ),
		'during' => __( 'During the session', 'spp-tools' ),
		'after'  => __( 'After the session', 'spp-tools' ),
	);
}

add_action( 'add_meta_boxes_page', function ( $post ) {
	$parent = $post->post_parent ? get_page_template_slug( $post->post_parent ) : '';
	if ( 'page-templates/template-tools.php' !== $parent && ! get_post_meta( $post->ID, '_spp_tool_stage', true ) ) {
		return;
	}
	add_meta_box( 'sppt-stage', __( 'Tool group', 'spp-tools' ), function ( $post ) {
		wp_nonce_field( 'sppt_stage', 'sppt_stage_nonce' );
		$cur = get_post_meta( $post->ID, '_spp_tool_stage', true );
		echo '<p><label for="sppt-stage-sel">' . esc_html__( 'Show this tool under', 'spp-tools' ) . '</label></p><select id="sppt-stage-sel" name="sppt_stage" style="width:100%"><option value="">' . esc_html__( '— no group —', 'spp-tools' ) . '</option>';
		foreach ( sppt_stages() as $k => $l ) {
			echo '<option value="' . esc_attr( $k ) . '" ' . selected( $cur, $k, false ) . '>' . esc_html( $l ) . '</option>';
		}
		echo '</select>';
	}, 'page', 'side' );
} );

add_action( 'save_post_page', function ( $post_id ) {
	if ( ! isset( $_POST['sppt_stage_nonce'] ) || ! wp_verify_nonce( sanitize_key( $_POST['sppt_stage_nonce'] ), 'sppt_stage' ) || ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	$v = isset( $_POST['sppt_stage'] ) ? sanitize_key( $_POST['sppt_stage'] ) : '';
	if ( isset( sppt_stages()[ $v ] ) ) {
		update_post_meta( $post_id, '_spp_tool_stage', $v );
	} else {
		delete_post_meta( $post_id, '_spp_tool_stage' );
	}
} );
