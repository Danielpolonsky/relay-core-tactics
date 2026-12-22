"""Validate an unsigned iPhone archive before transferring it to Windows."""
import plistlib
from pathlib import Path
import struct
import sys
import zipfile

def check(path):
    with zipfile.ZipFile(path) as archive:
        prefix = 'Payload/Relay.app/'
        assert archive.testzip() is None
        assert all(n.startswith(prefix) or n == 'Payload/' for n in archive.namelist())
        info = plistlib.loads(archive.read(prefix + 'Info.plist'))
        assert info['UIStatusBarHidden'] and info['UIViewControllerBasedStatusBarAppearance']
        assert info['CFBundleSupportedPlatforms'] == ['iPhoneOS']
        assert info['UIDeviceFamily'] == [1]
        assert info['CFBundleIdentifier'] == 'com.danielpolonsky.relay.garden'
        assert info['UISupportedInterfaceOrientations'] == ['UIInterfaceOrientationPortrait']
        scenes = info['UIApplicationSceneManifest']['UISceneConfigurations']
        scene = scenes['UIWindowSceneSessionRoleApplication'][0]['UISceneDelegateClassName']
        for scale in (2, 3):
            data = archive.read(prefix + 'Icon60@%dx.png' % scale)
            assert data[:8] == b'\x89PNG\r\n\x1a\n'
            assert struct.unpack_from('>II', data, 16) == (scale*60, scale*60)
        exe = prefix + info['CFBundleExecutable']
        assert (archive.getinfo(exe).external_attr >> 16) & 0o111
        binary = archive.read(exe)
        magic, cpu, _, kind, count, size, flags, _ = struct.unpack_from('<8I', binary)
        assert (magic, cpu, kind) == (0xfeedfacf, 0x100000c, 2)
        assert flags & 0x200000  # position-independent executable
        offset, platform, entry, libs = 32, None, None, []
        for _ in range(count):
            cmd, length = struct.unpack_from('<II', binary, offset)
            assert length >= 8 and offset + length <= len(binary)
            if cmd == 0x32:
                platform, minimum = struct.unpack_from('<II', binary, offset+8)
                assert minimum == 16 << 16
            if cmd == 0x80000028:
                entry = struct.unpack_from('<Q', binary, offset+8)[0]
            if cmd == 0xc:
                start = offset + struct.unpack_from('<I', binary, offset+8)[0]
                libs.append(binary[start:offset+length].split(b'\0')[0].decode())
            offset += length
        assert offset == 32 + size and platform == 2 and 0 < entry < len(binary)
        assert all(lib.startswith(('/System/Library/Frameworks/', '/usr/lib/')) for lib in libs)
        for framework in ('UIKit','WebKit','Foundation'):
            assert any(lib.endswith('/' + framework) for lib in libs)
        for symbol in [scene, 'RelayApp', 'prefersStatusBarHidden', 'topEdgeEffect',
                       'setContentInsetAdjustmentBehavior:', 'webViewWebContentProcessDidTerminate:',
                       'https://relay-core-tactics.daniel-polonsky22.workers.dev/?standalone=1']:
            assert symbol.encode() in binary, symbol
        print('Verified iPhone arm64, entry point, scene, game URL, fullscreen controls, icons and ZIP integrity.')
        print('Linked libraries:', ', '.join(Path(p).name for p in libs))
if __name__ == '__main__':
    check(sys.argv[1])
