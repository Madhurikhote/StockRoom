const crypto = require('crypto');

const API_URL = 'http://localhost:5000';
const ITEM_ID = `PARALLEL_TEST_${crypto.randomUUID()}`;
const SITE_ID = 'TEST_STORE_001';
const TOTAL_ENTRIES = 50;

async function runTest() {
    console.log('Starting 50 parallel stock movements...');

    const results = await Promise.all(
        Array.from({ length: TOTAL_ENTRIES }, (_, index) =>
            fetch(`${API_URL}/movements`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    itemId: ITEM_ID,
                    siteId: SITE_ID,
                    quantity: 1,
                    actor: `ParallelTest_${index + 1}`
                })
            })
        )
    );

    const successful = results.filter(r => r.status === 201).length;

    const stockResponse = await fetch(
        `${API_URL}/movements/stock/${ITEM_ID}/${SITE_ID}`
    );

    const stockData = await stockResponse.json();

    console.log('Total entries:', TOTAL_ENTRIES);
    console.log('Successful entries:', successful);
    console.log('Failed entries:', TOTAL_ENTRIES - successful);
    console.log('Final stock:', stockData.stockOnHand);
    console.log('Expected stock:', TOTAL_ENTRIES);

    if (successful === TOTAL_ENTRIES &&
        stockData.stockOnHand === TOTAL_ENTRIES) {
        console.log('PASS: 50 parallel entries test successful!');
    } else {
        console.log('FAIL: Test failed!');
        process.exitCode = 1;
    }
}

runTest().catch(console.error);