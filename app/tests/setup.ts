// the tests run on the fake data set of mocks/, never on the real data
import path from 'node:path'

process.env.CITADEL_DATA_DIR ||= path.resolve('mocks')
