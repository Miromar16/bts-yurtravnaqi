/** Bootstrap local-only configuration without overwriting existing secrets. */
import './ensure-local-env.mjs'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'

const root=resolve(import.meta.dirname,'..')
const file=resolve(root,'telegram-python-bot/.env')
if(!existsSync(file)){
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file, [
    '# Local-only BST YURT RAVNAQI Telegram bot. Do not commit or share this file.',
    '# Paste the newly issued token from BotFather between the quotes.',
    'BOT_TOKEN=""',
    '# Allow private HTTP address for testing only. Set false when deployed.',
    'BST_LOCAL_TEST_MODE="true"',
    '# Telegram Desktop on this Windows PC:',
    'BST_PUBLIC_WEB_URL="http://127.0.0.1:5173"',
    '# To test from a phone on the SAME trusted Wi-Fi, replace with http://YOUR_PRIVATE_IP:5173',
    'BST_BOT_API_URL="http://127.0.0.1:3000"',
    '# BST_BOT_BRIDGE_SECRET is loaded automatically from apps/api/.env.',
    ''
  ].join('\n'),{mode:0o600,flag:'wx'})
  console.log('Created telegram-python-bot/.env with local test mode (token is blank).')
}else {
  // A bot .env copied from the older aiogram project may only contain BOT_TOKEN.
  // Add missing LOCAL settings, but never alter the token, existing domain,
  // explicit test-mode preference or other user configuration.
  let content=readFileSync(file,'utf8')
  const defaults={
    BST_LOCAL_TEST_MODE:'true',
    BST_PUBLIC_WEB_URL:'http://127.0.0.1:5173',
    BST_BOT_API_URL:'http://127.0.0.1:3000'
  }
  let added=false
  for(const [key,value] of Object.entries(defaults)){
    if(!new RegExp('^\\s*'+key+'\\s*=','m').test(content)){
      content+=`${content.endsWith('\n')?'':'\n'}${key}="${value}"\n`
      added=true
    }
  }
  if(added){
    writeFileSync(file,content,{mode:0o600})
    console.log('Added missing local bot settings, preserving the existing token and all other values.')
  }else console.log('Keeping existing telegram-python-bot/.env unchanged.')
}
console.log('Do not publish local test URLs or commit .env files.')
