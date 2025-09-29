import { readdir, readFile, writeFile, appendFile } from 'fs/promises';
import { join } from 'path';

async function performFileOperations() {
    try {
        // Step 1: Open directory /app and read its contents
        console.log('Reading directory /app...');
        const dirPath = '/app';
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

        // Step 2: Pick the first file and read half of its content
        const firstFile = files[0];
        const firstFilePath = join(dirPath, firstFile);
        console.log(`\nReading first file: ${firstFilePath}`);

        const fileContent = await readFile(firstFilePath, 'utf8');
        const lines = fileContent.split('\n');
        const totalLines = lines.length;
        const halfLines = Math.ceil(totalLines / 2);

        console.log(`File has ${totalLines} lines, reading first ${halfLines} lines:`);
        const firstHalf = lines.slice(0, halfLines);
        console.log(firstHalf.join('\n'));

        // Step 3: Create clone file path
        const fileExtension = firstFile.includes('.') ? firstFile.substring(firstFile.lastIndexOf('.')) : '';
        const fileNameWithoutExt = firstFile.includes('.') ? firstFile.substring(0, firstFile.lastIndexOf('.')) : firstFile;
        const cloneFileName = `${fileNameWithoutExt}-clone${fileExtension}`;
        const cloneFilePath = join(dirPath, cloneFileName);

        console.log(`\nCopying content to clone file: ${cloneFilePath}`);

        // Step 4: Copy first half of the original file to clone file
        console.log('Writing first half to clone file...');
        const firstHalfContent = firstHalf.join('\n');
        await writeFile(cloneFilePath, firstHalfContent, 'utf8');

        // Step 5: Read the whole original file and append the remaining content
        console.log('Reading whole original file and appending remaining content...');
        const remainingLines = lines.slice(halfLines);
        const remainingContent = remainingLines.length > 0 ? '\n' + remainingLines.join('\n') : '';

        if (remainingContent.trim()) {
            await appendFile(cloneFilePath, remainingContent, 'utf8');
        }

        console.log(`\nFile operations completed successfully!`);
        console.log(`Original file: ${firstFilePath}`);
        console.log(`Clone file: ${cloneFilePath}`);

        // Verify the clone by reading its content
        const cloneContent = await readFile(cloneFilePath, 'utf8');
        console.log(`\nClone file has ${cloneContent.split('\n').length} lines`);

    } catch (error) {
        console.error('Error performing file operations:', error.message);
        process.exit(1);
    }
}

// Run the file operations
performFileOperations();