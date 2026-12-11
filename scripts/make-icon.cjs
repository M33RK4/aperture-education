// makes build/icon.png: the aperture logo coloured blue (so it looks different from the normal orange Aperture Tunes)
// with a graduation cap in the middle.
// run it with `npm run icon`
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const toUrl = (buf) => 'data:image/svg+xml;base64,' + Buffer.from(buf).toString('base64');
const logo = toUrl(fs.readFileSync(path.join(__dirname, '..', 'public', 'aperture-science.svg')));
const cap = toUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path d="M50 20 97 41 50 62 3 41Z"/><path d="M24 56v17c0 6 12 11 26 11s26-5 26-11V56L50 67.5Z"/>
  <path d="M88 46h5v24h-5z"/><circle cx="90.5" cy="74" r="5"/>
</svg>`);
const fill = 'radial-gradient(circle,#9ad4ff 20%,#40a0ff 75%)';

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 512, height: 512, show: false, frame: false, transparent: true, useContentSize: true });
  const html = `<html><body style="margin:0;background:transparent">
    <div style="position:relative;width:512px;height:512px">
      <div style="position:absolute;inset:0;background:${fill};-webkit-mask:url(${logo}) center/contain no-repeat"></div>
      <div style="position:absolute;left:27%;top:28%;width:46%;height:46%;background:${fill};-webkit-mask:url(${cap}) center/contain no-repeat"></div>
    </div></body></html>`;
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 400));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 });
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'icon.png'), img.resize({ width: 512, height: 512 }).toPNG());
  app.quit();
});
