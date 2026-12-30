import {makeBook,type BookInput} from './reportBook';

self.onmessage=({data}:{data:BookInput})=>{
  try{
    const book=makeBook(data,progress=>self.postMessage({progress}));
    self.postMessage({book});
  }catch(e){
    self.postMessage({error:e instanceof Error?e.message:'Unable to calculate this report.'});
  }
};
