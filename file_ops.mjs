import { readdir, open } from 'fs/promises';
import { createReadStream, createWriteStream } from 'fs';
import { createInterface } from 'readline';
import { join } from 'path';

async function countFileLines(filePath) {
    return new Promise((resolve, reject) => {
        let lineCount = 0;
        const rl = createInterface({
            input: createReadStream(filePath),
            crlfDelay: Infinity
        });

        rl.on('line', () => {
            lineCount++;
        });

        rl.on('close', () => {
            resolve(lineCount);
        });

        rl.on('error', reject);
    });
}

async function readHalfFile(filePath, totalLines) {
    return new Promise((resolve, reject) => {
        const halfLines = Math.ceil(totalLines / 2);
        const lines = [];
        let currentLine = 0;

        const rl = createInterface({
            input: createReadStream(filePath),
            crlfDelay: Infinity
        });

        rl.on('line', (line) => {
            currentLine++;
            lines.push(line);
            console.log(line);

            if (currentLine >= halfLines) {
                rl.close();
            }
        });

        rl.on('close', () => {
            resolve(lines);
        });

        rl.on('error', reject);
    });
}

async function copyFileInTwoParts(sourcePath, destPath, totalLines) {
    const halfLines = Math.ceil(totalLines / 2);

    // First part: write first half using file handle
    console.log('Writing first half to clone file...');

    return new Promise((resolve, reject) => {
        const lines = [];
        let currentLine = 0;

        const rl = createInterface({
            input: createReadStream(sourcePath),
            crlfDelay: Infinity
        });

        // Collect all lines first
        rl.on('line', (line) => {
            lines.push(line);
        });

        rl.on('close', async () => {
            try {
                // Write first half
                const writeHandle = await open(destPath, 'w');

                for (let i = 0; i < halfLines && i < lines.length; i++) {
                    if (i > 0) {
                        await writeHandle.write('\n');
                    }
                    await writeHandle.write(lines[i]);
                }

                await writeHandle.close();

                // Second part: append remaining lines
                console.log('Appending remaining content to clone file...');
                const appendHandle = await open(destPath, 'a');

                for (let i = halfLines; i < lines.length; i++) {
                    await appendHandle.write('\n' + lines[i]);
                }

                await appendHandle.close();
                resolve();

            } catch (error) {
                reject(error);
            }
        });

        rl.on('error', reject);
    });
}

async function performReadOperations() {
    const filePath = '/app/global.json';

    try {
        console.log('=== PERFORMING READ OPERATIONS ON /app/global.json ===\n');

        // Operation 1: Read and print the whole file
        console.log('1. Reading and printing the whole file:');
        console.log('----------------------------------------');
        const wholeFileContent = await readFileCompletely(filePath);
        console.log(wholeFileContent);
        console.log('\n');

        // Operation 2: Read half the file, print it, read the rest, then print it
        console.log('2. Reading file in two halves:');
        console.log('-------------------------------');
        await readFileInTwoHalves(filePath);
        console.log('\n');

        // Operation 3: Read the file line by line
        console.log('3. Reading file line by line:');
        console.log('------------------------------');
        await readFileLineByLine(filePath);

    } catch (error) {
        console.error('Error performing read operations:', error.message);
        process.exit(1);
    }
}

async function readFileCompletely(filePath) {
    return new Promise((resolve, reject) => {
        let content = '';
        const rl = createInterface({
            input: createReadStream(filePath),
            crlfDelay: Infinity
        });

        rl.on('line', (line) => {
            content += line + '\n';
        });

        rl.on('close', () => {
            resolve(content.trimEnd()); // Remove the last newline
        });

        rl.on('error', reject);
    });
}

async function readFileInTwoHalves(filePath) {
    return new Promise((resolve, reject) => {
        const lines = [];

        const rl = createInterface({
            input: createReadStream(filePath),
            crlfDelay: Infinity
        });

        // Collect all lines first
        rl.on('line', (line) => {
            lines.push(line);
        });

        rl.on('close', () => {
            const totalLines = lines.length;
            const halfLines = Math.ceil(totalLines / 2);

            console.log(`First half (lines 1-${halfLines} of ${totalLines}):`);
            for (let i = 0; i < halfLines; i++) {
                console.log(lines[i]);
            }

            console.log(`\nSecond half (lines ${halfLines + 1}-${totalLines} of ${totalLines}):`);
            for (let i = halfLines; i < totalLines; i++) {
                console.log(lines[i]);
            }

            resolve();
        });

        rl.on('error', reject);
    });
}

async function readFileLineByLine(filePath) {
    return new Promise((resolve, reject) => {
        let lineNumber = 1;

        const rl = createInterface({
            input: createReadStream(filePath),
            crlfDelay: Infinity
        });

        rl.on('line', (line) => {
            console.log(`Line ${lineNumber}: ${line}`);
            lineNumber++;
        });

        rl.on('close', () => {
            console.log(`\nFinished reading ${lineNumber - 1} lines.`);
            resolve();
        });

        rl.on('error', reject);
    });
}

async function performFileOperations() {
    try {
        // Step 1: Open directory /app and read its contents
        console.log('Reading directory /app...');
        const dirPath = '/app';
        // const dirPath = 'g:/app';
        // const dirPath = '/mnt/g/dev/metalbear/sample'; // For testing in local environment
        // const files = await readdir(dirPath);

        if (files.length === 0) {
            console.log('No files found in /app directory');
            return;
        }

        console.log('Files in /app directory:');
        files.forEach(file => {
            const fullPath = join(dirPath, file);
            console.log(fullPath);
        });

        // Step 2: Pick the first file and count its lines
        const firstFile = files[0];
        const firstFilePath = join(dirPath, firstFile);
        console.log(`\nAnalyzing first file: ${firstFilePath}`);

        const totalLines = await countFileLines(firstFilePath);
        const halfLines = Math.ceil(totalLines / 2);

        console.log(`File has ${totalLines} lines, reading first ${halfLines} lines:`);

        // Step 3: Read half of the file content using readline
        const firstHalfLines = await readHalfFile(firstFilePath, totalLines);

        // Step 4: Create clone file path
        const fileExtension = firstFile.includes('.') ? firstFile.substring(firstFile.lastIndexOf('.')) : '';
        const fileNameWithoutExt = firstFile.includes('.') ? firstFile.substring(0, firstFile.lastIndexOf('.')) : firstFile;
        const cloneFileName = `${fileNameWithoutExt}-clone${fileExtension}`;
        const cloneFilePath = join(dirPath, cloneFileName);

        console.log(`\nCopying content to clone file: ${cloneFilePath}`);

        // Step 5: Copy file in two parts using file handles and positioning
        await copyFileInTwoParts(firstFilePath, cloneFilePath, totalLines);

        console.log(`\nFile operations completed successfully!`);
        console.log(`Original file: ${firstFilePath}`);
        console.log(`Clone file: ${cloneFilePath}`);

        // Verify the clone by counting its lines
        const cloneLines = await countFileLines(cloneFilePath);
        console.log(`\nClone file has ${cloneLines} lines`);

    } catch (error) {
        console.error('Error performing file operations:', error.message);
        process.exit(1);
    }
}

// performFileOperations();

// Run the file operations
performReadOperations();