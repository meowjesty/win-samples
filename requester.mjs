#!/usr/bin/env node

import { request as httpsRequest } from 'https';
import { request as httpRequest } from 'http';
import { URL } from 'url';

/**
 * Makes an HTTP/HTTPS request and returns a promise with the response
 * @param {string} url - The URL to request
 * @param {Object} options - Additional request options
 * @returns {Promise<Object>} Promise that resolves to response data
 */
function makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        console.log(`isHttps: ${isHttps}`);

        const requestOptions = {
            hostname: urlObj.hostname,
            port: urlObj.port || (isHttps ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            method: options.method || 'GET',
            headers: {
                'User-Agent': 'Node.js API Requester',
                'Accept': 'application/json',
                ...options.headers
            }
        };

        const request = isHttps ? httpsRequest : httpRequest;
        const req = request(requestOptions, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const parsedData = JSON.parse(data);
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        data: parsedData
                    });
                } catch (error) {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        data: data
                    });
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.end();
    });
}

/**
 * Example 1: GitHub API - Get repositories for a user
 */
async function testGitHubAPI() {
    console.log('📡 Making request to GitHub API for public repositories...');
    const reposUrl = 'https://api.github.com/users/octocat/repos';
    const reposResponse = await makeRequest(reposUrl);

    console.log(`Status: ${reposResponse.statusCode}`);
    console.log('Response data (first 3 repositories):');

    if (Array.isArray(reposResponse.data)) {
        const firstThreeRepos = reposResponse.data.slice(0, 3);
        firstThreeRepos.forEach((repo, index) => {
            console.log(`  ${index + 1}. ${repo.name} (${repo.full_name})`);
            console.log(`     Description: ${repo.description || 'No description'}`);
            console.log(`     Stars: ${repo.stargazers_count}, Language: ${repo.language || 'N/A'}`);
        });

        // Get detailed information about the first repository
        if (reposResponse.data.length > 0) {
            const firstRepo = reposResponse.data[0];
            console.log(`\n🔍 Getting detailed information for repository: ${firstRepo.name}`);

            const repoDetailUrl = firstRepo.url;
            const repoDetailResponse = await makeRequest(repoDetailUrl);

            console.log(`Status: ${repoDetailResponse.statusCode}`);
            console.log('Detailed repository information:');
            console.log(`  Name: ${repoDetailResponse.data.name}`);
            console.log(`  Full Name: ${repoDetailResponse.data.full_name}`);
            console.log(`  Description: ${repoDetailResponse.data.description || 'No description'}`);
            console.log(`  Created: ${repoDetailResponse.data.created_at}`);
            console.log(`  Updated: ${repoDetailResponse.data.updated_at}`);
            console.log(`  Size: ${repoDetailResponse.data.size} KB`);
            console.log(`  Default Branch: ${repoDetailResponse.data.default_branch}`);
            console.log(`  Open Issues: ${repoDetailResponse.data.open_issues_count}`);
        }
    }
}

/**
 * Example 2: JSONPlaceholder API - Get posts, then get a specific post
 */
async function testJSONPlaceholderAPI() {
    console.log('📡 Making request to JSONPlaceholder API for posts...');
    const postsUrl = 'https://jsonplaceholder.typicode.com/posts';
    const postsResponse = await makeRequest(postsUrl);

    console.log(`Status: ${postsResponse.statusCode}`);
    console.log('Response data (first 5 posts):');

    if (Array.isArray(postsResponse.data)) {
        const firstFivePosts = postsResponse.data.slice(0, 5);
        firstFivePosts.forEach((post, index) => {
            console.log(`  ${index + 1}. Post ID: ${post.id}`);
            console.log(`     Title: ${post.title}`);
            console.log(`     User ID: ${post.userId}`);
        });

        // Get detailed information about the first post
        if (postsResponse.data.length > 0) {
            const firstPost = postsResponse.data[0];
            console.log(`\n🔍 Getting detailed information for post ID: ${firstPost.id}`);

            const postDetailUrl = `https://jsonplaceholder.typicode.com/posts/${firstPost.id}`;
            const postDetailResponse = await makeRequest(postDetailUrl);

            console.log(`Status: ${postDetailResponse.statusCode}`);
            console.log('Detailed post information:');
            console.log(`  ID: ${postDetailResponse.data.id}`);
            console.log(`  User ID: ${postDetailResponse.data.userId}`);
            console.log(`  Title: ${postDetailResponse.data.title}`);
            console.log(`  Body: ${postDetailResponse.data.body.substring(0, 100)}...`);

            // Get comments for this post
            console.log(`\n💬 Getting comments for post ID: ${firstPost.id}`);
            const commentsUrl = `https://jsonplaceholder.typicode.com/posts/${firstPost.id}/comments`;
            const commentsResponse = await makeRequest(commentsUrl);

            console.log(`Status: ${commentsResponse.statusCode}`);
            console.log(`Number of comments: ${commentsResponse.data.length}`);
            if (commentsResponse.data.length > 0) {
                console.log('First comment:');
                console.log(`  Name: ${commentsResponse.data[0].name}`);
                console.log(`  Email: ${commentsResponse.data[0].email}`);
                console.log(`  Body: ${commentsResponse.data[0].body.substring(0, 100)}...`);
            }
        }
    }
}

/**
 * Example 3: Echo Server - Test internal cluster communication
 * Makes requests to the echoserver service in the echoserver namespace
 */
async function testEchoServer() {
    console.log('📡 Making request to echo-server within Kubernetes cluster...');

    // Use the fully qualified service name for cross-namespace communication
    // const echoServerUrl = 'http://echoserver.echoserver.svc.cluster.local';
    const echoServerUrl = 'http://10.103.252.254';

    try {
        // Test basic GET request
        console.log('🔍 Testing GET request to echo server...');
        const getResponse = await makeRequest(echoServerUrl);

        console.log(`Status: ${getResponse.statusCode}`);
        console.log('Echo server response:');
        console.log(`  Request Method: ${getResponse.data?.request?.method || 'N/A'}`);
        console.log(`  Request URL: ${getResponse.data?.request?.url || 'N/A'}`);
        console.log(`  Host: ${getResponse.data?.request?.headers?.host || 'N/A'}`);
        console.log(`  User-Agent: ${getResponse.data?.request?.headers?.['user-agent'] || 'N/A'}`);

        // Test with custom headers and path
        console.log('\n🔍 Testing GET request with custom path and headers...');
        const customResponse = await makeRequest(`${echoServerUrl}/api/test`, {
            headers: {
                'X-Custom-Header': 'mirrord-test',
                'X-Request-ID': Date.now().toString()
            }
        });

        console.log(`Status: ${customResponse.statusCode}`);
        console.log('Echo server response with custom headers:');
        console.log(`  Request Path: ${customResponse.data?.request?.url || 'N/A'}`);
        console.log(`  Custom Header: ${customResponse.data?.request?.headers?.['x-custom-header'] || 'N/A'}`);
        console.log(`  Request ID: ${customResponse.data?.request?.headers?.['x-request-id'] || 'N/A'}`);

    } catch (error) {
        console.error('❌ Error connecting to echo server:', error.message);
        console.log('💡 Make sure the echo server is deployed and running in the cluster');
        console.log('   kubectl get pods -n echoserver');
        console.log('   kubectl get services -n echoserver');

        while (true) {}
    }
}

/**
 * Main function that demonstrates API requests
 */
async function main() {
    try {
        console.log('🚀 Starting API requests demonstration...\n');

        // Example 1: GitHub API
        // await testGitHubAPI();
        // console.log('\n' + '='.repeat(60) + '\n');

        // Example 2: JSONPlaceholder API
        // await testJSONPlaceholderAPI();
        // console.log('\n' + '='.repeat(60) + '\n');

        // Example 3: Echo Server (Kubernetes cluster internal)
        await testEchoServer();
        console.log('\n' + '='.repeat(60) + '\n');

        console.log('\n✅ All API requests completed successfully!');

    } catch (error) {
        console.error('❌ Error occurred:', error.message);
        process.exit(1);
    }
}

// Run the main function
main();