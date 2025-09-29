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
    const writeHandle = await open(destPath, 'w');

    return new Promise((resolve, reject) => {
        let currentLine = 0;
        let isFirstLine = true;

        const rl = createInterface({
            input: createReadStream(sourcePath),
            crlfDelay: Infinity
        });

        rl.on('line', async (line) => {
            currentLine++;
            try {
                if (!isFirstLine) {
                    await writeHandle.write('\n');
                }
                await writeHandle.write(line);
                isFirstLine = false;

                if (currentLine >= halfLines) {
                    rl.close();
                }
            } catch (error) {
                rl.close();
                reject(error);
            }
        });

        rl.on('close', async () => {
            try {
                await writeHandle.close();

                // Second part: append remaining lines using append mode
                console.log('Appending remaining content to clone file...');
                const appendHandle = await open(destPath, 'a');

                const rl2 = createInterface({
                    input: createReadStream(sourcePath),
                    crlfDelay: Infinity
                });

                let lineNumber = 0;
                rl2.on('line', async (line) => {
                    lineNumber++;
                    if (lineNumber > halfLines) {
                        try {
                            await appendHandle.write('\n' + line);
                        } catch (error) {
                            rl2.close();
                            reject(error);
                        }
                    }
                });

                rl2.on('close', async () => {
                    try {
                        await appendHandle.close();
                        resolve();
                    } catch (error) {
                        reject(error);
                    }
                });

                rl2.on('error', reject);
            } catch (error) {
                reject(error);
            }
        });

        rl.on('error', reject);
    });
}

async function performFileOperations() {
    try {
        // Step 1: Open directory /app and read its contents
        console.log('Reading directory /app...');
        // const dirPath = '/app';
        const dirPath = '/mnt/g/dev/metalbear/sample';
        const files = await readdir(dirPath);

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

// Run the file operations
performFileOperations();