#!/bin/bash

echo "========================================="
echo "     iOS DFU 问题排查脚本"
echo "========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}1. 检查 MTE 工程中的 DFU 固件文件${NC}"
echo "-----------------------------------------"
MTE_PATH="/Users/aa/Desktop/RN/LoRa/MKLoRaWANMTE"

echo "查找 MTE 中的 DFU ZIP 文件..."
find "$MTE_PATH" -name "*.zip" 2>/dev/null | grep -i dfu || echo "未找到 DFU ZIP 文件"
echo ""

echo "查找 MTE 中的 DFU 目录..."
find "$MTE_PATH" -type d -name "*dfu*" -o -name "*DFU*" 2>/dev/null | grep -v Pods || echo "未找到 DFU 目录"
echo ""

echo "查找 MTE 中的 DFU 固件文件 (.bin, .dat, .hex)..."
find "$MTE_PATH" -name "*.bin" -o -name "*.dat" -o -name "*.hex" 2>/dev/null | head -20
echo ""

echo "检查 MTE iOS 项目资源目录..."
ls -la "$MTE_PATH/ios/MKLoRaWANMTE/" 2>/dev/null | grep -E "\.zip|\.bin|\.dat|dfu|firmware" || echo "未找到固件文件"
echo ""

echo "检查 MTE Android assets 目录..."
ls -la "$MTE_PATH/android/app/src/main/assets/" 2>/dev/null | grep -E "dfu|firmware" || echo "未找到 assets/dfu 目录"
if [ -d "$MTE_PATH/android/app/src/main/assets/dfu" ]; then
    ls -la "$MTE_PATH/android/app/src/main/assets/dfu/"
fi
echo ""

echo -e "${BLUE}2. 检查 MT 工程中的 DFU 固件文件${NC}"
echo "-----------------------------------------"
MT_PATH="/Users/aa/Desktop/RN/LoRa/MKLoRaWANMT"

echo "查找 MT 中的 DFU ZIP 文件..."
find "$MT_PATH" -name "*.zip" 2>/dev/null | grep -i dfu || echo "未找到 DFU ZIP 文件"
echo ""

echo "检查 MT iOS 项目资源目录..."
ls -la "$MT_PATH/ios/MKLoRaWANMT/" 2>/dev/null | grep -E "\.zip|\.bin|\.dat|dfu|firmware" || echo "未找到固件文件"
echo ""

echo "检查 MT Android assets 目录..."
ls -la "$MT_PATH/android/app/src/main/assets/" 2>/dev/null | grep -E "dfu|firmware" || echo "未找到 assets/dfu 目录"
if [ -d "$MT_PATH/android/app/src/main/assets/dfu" ]; then
    ls -la "$MT_PATH/android/app/src/main/assets/dfu/"
fi
echo ""

echo -e "${BLUE}3. 检查 MTE 中 DFU 固件引用的路径${NC}"
echo "-----------------------------------------"
echo "查找 MTE 中 startDFU 调用的文件名..."
grep -r "startDFU" "$MTE_PATH/src/" --include="*.ts" --include="*.tsx" -n 2>/dev/null | head -10
echo ""

echo "查找 MTE 中 DFU 相关的常量定义..."
grep -r "DFU" "$MTE_PATH/src/constants/" --include="*.ts" --include="*.tsx" -n 2>/dev/null | head -10
echo ""

echo "查找 MTE 中 DFU 相关的配置..."
grep -r "dfu" "$MTE_PATH/src/sdk/" --include="*.ts" --include="*.tsx" -n 2>/dev/null | grep -v ".d.ts" | head -20
echo ""

echo -e "${BLUE}4. 检查两个工程的 DFU 实现差异${NC}"
echo "-----------------------------------------"
echo "对比 MTE 和 MT 的 DFU Native 实现..."
if [ -f "$MTE_PATH/ios/MKLoRaWANMTE/MKMUNative.m" ]; then
    echo "MTE MKMUNative.m 存在"
    grep -A 5 "startDFU" "$MTE_PATH/ios/MKLoRaWANMTE/MKMUNative.m" | head -20
fi
echo ""

if [ -f "$MT_PATH/ios/MKLoRaWANMT/MKMTNative.m" ]; then
    echo "MT MKMTNative.m 存在"
    grep -A 5 "startDFU" "$MT_PATH/ios/MKLoRaWANMT/MKMTNative.m" 2>/dev/null | head -20
else
    echo "⚠️  MKMTNative.m 不存在，检查其他文件名..."
    ls -la "$MT_PATH/ios/MKLoRaWANMT/" | grep -E "Native|Dfu"
fi
echo ""

echo -e "${BLUE}5. 检查 Xcode 项目配置${NC}"
echo "-----------------------------------------"
echo "检查 MTE Xcode 项目中的 DFU 资源引用..."
grep -i "dfu" "$MTE_PATH/ios/MKLoRaWANMTE.xcodeproj/project.pbxproj" 2>/dev/null | head -10 || echo "未找到"
echo ""

echo "检查 MT Xcode 项目中的 DFU 资源引用..."
grep -i "dfu" "$MT_PATH/ios/MKLoRaWANMT.xcodeproj/project.pbxproj" 2>/dev/null | head -10 || echo "未找到"
echo ""

echo -e "${BLUE}6. 检查 Podfile 中的 DFU 库${NC}"
echo "-----------------------------------------"
echo "MTE Podfile:"
grep -i "dfu" "$MTE_PATH/ios/Podfile" 2>/dev/null || echo "未找到 DFU 相关 pod"
echo ""

echo "MT Podfile:"
grep -i "dfu" "$MT_PATH/ios/Podfile" 2>/dev/null || echo "未找到 DFU 相关 pod"
echo ""

echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}排查完成！请将输出结果发给我分析。${NC}"
echo -e "${YELLOW}=========================================${NC}"
