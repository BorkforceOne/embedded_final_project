/*
 * main.c
 *
 * Created: 12/3/2015 4:26:42 PM
 *  Author: mkg
 */ 

#include "system.h"
#include <stdio.h>
#include "lib/uart/uart.h"
#include "lib/print_tools/print_tools.h"
#include "lib/clock/clock.h"
#include "lib/lcd/lcd.h"
#include "lib/snes/snes.h"
#include "lib/kb/kb.h"
#include "lib/spi/spi.h"
#include "lib/sdcard/sdcard.h"
#include "lib/fat32/fat32.h"
#include "lib/audio/audio.h"
#include "game/game.h"

// The original start-up code lived in an untracked test.c and was lost. This is
// a reconstruction from what each library needs, so the order matters:
//  - clock before game_run(), which seeds rand() from it. Starting it before the
//    SD card also lets the card's variable start-up time vary the seed.
//  - SPI, then the SD card, then FAT32, then audio, which streams from FAT32.
//  - audio before game_run(), because audio_init() overwrites all of DDRD and
//    would turn the LED pins back into inputs.
int main(void)
{
	uart_init();
	pt_clear_screen();
	printf("UART ready.\n");
	
	clock_init();
	lcd_init();
	snes_init();
	kb_init();
	
	spi_init();
	int8_t sd_error = sd_init();
	if (sd_error) {
		// The FAT32 code never returns if there is no card, so stop here
		printf("SD card error %d\n", sd_error);
		lcd_print(0, 0, 0, "SD card error");
		while (1);
	}
	printf("SD ready.\n");
	
	fat32_init();
	audio_init();
	
	game_run();
}
