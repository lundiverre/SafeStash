// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SafeStash {
    struct Stash {
        address owner;
        string label;
        uint256 amount;
        uint256 unlockAt;
        bool withdrawn;
        uint256 createdAt;
    }

    Stash[] public stashes;
    mapping(address => uint256[]) private myStashes;

    function deposit(string calldata label, uint256 unlockAt) external payable returns (uint256) {
        require(msg.value > 0, "Amount required");
        require(unlockAt > block.timestamp, "Must be future");
        uint256 id = stashes.length;
        stashes.push(Stash(msg.sender, label, msg.value, unlockAt, false, block.timestamp));
        myStashes[msg.sender].push(id);
        return id;
    }

    function withdraw(uint256 id) external {
        Stash storage s = stashes[id];
        require(s.owner == msg.sender, "Not owner");
        require(block.timestamp >= s.unlockAt, "Still locked");
        require(!s.withdrawn, "Already withdrawn");
        s.withdrawn = true;
        payable(msg.sender).transfer(s.amount);
    }

    function getStash(uint256 id) external view returns (Stash memory) { return stashes[id]; }
    function getMyStashes() external view returns (uint256[] memory) { return myStashes[msg.sender]; }
    function totalStashes() external view returns (uint256) { return stashes.length; }
}
