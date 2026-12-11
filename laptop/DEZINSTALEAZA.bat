@echo off
title ELECTRIC - dezinstalare de pe laptop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0program\windows\electric.ps1" uninstall
