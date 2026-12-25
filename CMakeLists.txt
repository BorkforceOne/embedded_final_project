cmake_minimum_required(VERSION 3.25)
project(simon C)

# Keep in step with .github/workflows/build.yml.
set(EXPECTED_GCC 16.1.0)
if(NOT CMAKE_C_COMPILER_VERSION VERSION_EQUAL EXPECTED_GCC)
  message(WARNING "Tested with avr-gcc ${EXPECTED_GCC}, found ${CMAKE_C_COMPILER_VERSION}")
endif()

# The same optimisation levels and defines as the original Atmel Studio project.
set(CMAKE_C_FLAGS_DEBUG "-O1 -g2 -DDEBUG")
set(CMAKE_C_FLAGS_RELEASE "-Os -DNDEBUG")

set(MCU atmega644)
set(SRC src)

add_executable(simon
  ${SRC}/main.c
  ${SRC}/system.c
  ${SRC}/game/game.c
  ${SRC}/game/screen.c
  ${SRC}/game/screens/begin_screen.c
  ${SRC}/game/screens/gameover_screen.c
  ${SRC}/game/screens/name_select_screen.c
  ${SRC}/game/screens/playback_screen.c
  ${SRC}/game/screens/roundover_screen.c
  ${SRC}/game/screens/turn_screen.c
  ${SRC}/lib/audio/audio.c
  ${SRC}/lib/clock/clock.c
  ${SRC}/lib/fat32/fat32.c
  ${SRC}/lib/kb/kb.c
  ${SRC}/lib/lcd/lcd.c
  ${SRC}/lib/print_tools/print_tools.c
  ${SRC}/lib/sdcard/sdcard.c
  ${SRC}/lib/snes/snes.c
  ${SRC}/lib/spi/spi.c
  ${SRC}/lib/tasks/tasks.c
  ${SRC}/lib/uart/uart.c
)
set_target_properties(simon PROPERTIES SUFFIX .elf C_STANDARD 99 C_EXTENSIONS ON)
target_include_directories(simon PRIVATE ${SRC})
target_compile_options(simon PRIVATE
  -mmcu=${MCU} -Wall
  -funsigned-char -funsigned-bitfields -fpack-struct -fshort-enums
)
target_link_options(simon PRIVATE -mmcu=${MCU})
target_link_libraries(simon PRIVATE m)

find_program(AVR_SIZE avr-size REQUIRED)
set(HEX ${CMAKE_BINARY_DIR}/simon.hex)
add_custom_command(TARGET simon POST_BUILD
  COMMAND ${CMAKE_OBJCOPY} -O ihex -R .eeprom $<TARGET_FILE:simon> ${HEX}
  COMMAND ${AVR_SIZE} $<TARGET_FILE:simon>
  BYPRODUCTS ${HEX}
  VERBATIM
)

# Never part of a normal build: cmake --build --preset flash
set(AVRDUDE_PROGRAMMER dragon_isp CACHE STRING "avrdude -c value")
set(AVRDUDE_PORT usb CACHE STRING "avrdude -P value")
add_custom_target(flash
  COMMAND avrdude -c ${AVRDUDE_PROGRAMMER} -P ${AVRDUDE_PORT} -p ${MCU} -U flash:w:simon.hex:i
  WORKING_DIRECTORY ${CMAKE_BINARY_DIR}
  DEPENDS simon
  USES_TERMINAL
  VERBATIM
)
