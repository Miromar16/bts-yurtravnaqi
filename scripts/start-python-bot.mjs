/** Uses the Python virtualenv, no global Python/aiogram assumptions. */
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
const root=resolve(import.meta.dirname,'..')
const virtual=resolve(root,process.platform==='win32'?'telegram-python-bot/.venv/Scripts/python.exe':'telegram-python-bot/.venv/bin/python')
if(!existsSync(virtual)){
 console.error('Python bot dependencies missing. Run SETUP-LOCAL-WINDOWS.cmd first.')
 process.exit(1)
}
const bot=spawn(virtual,['bot.py'],{cwd:resolve(root,'telegram-python-bot'),stdio:'inherit',env:process.env})
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(!bot.killed)bot.kill(signal)})
bot.on('error',err=>{console.error('Cannot start the Python bot:',err.message);process.exitCode=1})
bot.on('exit',code=>{process.exitCode=code??0})
